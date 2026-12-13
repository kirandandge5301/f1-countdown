/**
 * /api/push and /api/cron.
 * - GET /api/push: whether alerts are set up here, and the public push key the browser needs.
 * - POST /api/push from a fan's browser: save | get | delete | test | rehearse (server/fanActions.ts).
 * - POST /api/push from the alarm clock (QStash, signed, live site only): plan | send | check |
 *   deliver (server/clockActions.ts).
 * - GET /api/cron: Vercel's daily cron (with CRON_SECRET). Makes sure the hourly planner is set,
 *   then plans. A backup for the hourly clock.
 */
import { fetchQualifying } from '../src/services/qualifying.js';
import { clockAction, plan, type ClockDeps } from './clockActions.js';
import { loadCalendar, loadContent } from './data.js';
import { SITE_URL, cronSecret, deployment, qstashConfig, redisConfig, vapidConfig, type QStashConfig } from './env.js';
import { fanAction } from './fanActions.js';
import { json, parseJson, readBody } from './http.js';
import { webPushSender } from './push.js';
import { ensureHourlyPlanner, qstashBooker, verifySignature } from './qstash.js';
import { createRedis, type Redis } from './redis.js';
import { fetchRaceResults } from './results.js';
import { sameSecret } from './store.js';

const CLOCK_ACTIONS = ['plan', 'send', 'check', 'deliver'];
/** The address the alarm clock calls (and signs). */
const CLOCK_URL = `${SITE_URL}/api/push`;

function clockDeps(redis: Redis, qstash: QStashConfig, send: ClockDeps['send']): ClockDeps {
  return {
    redis,
    send,
    book: qstashBooker(qstash, CLOCK_URL),
    now: () => new Date(),
    loadCalendar,
    loadContent,
    fetchQualifying,
    fetchResults: fetchRaceResults,
    siteUrl: SITE_URL,
  };
}

/** Sets the hourly planner at most every 6 hours (it is the same schedule each time). */
async function setClock(redis: Redis, qstash: QStashConfig): Promise<void> {
  if ((await redis.cmd<string | null>('SET', 'clock:set', '1', 'NX', 'EX', 6 * 3600)) !== 'OK') return;
  try {
    await ensureHourlyPlanner(qstash, CLOCK_URL);
  } catch (err) {
    await redis.cmd('DEL', 'clock:set');
    throw err;
  }
}

export async function handlePush(request: Request): Promise<Response> {
  const redis = redisConfig();
  const vapid = vapidConfig();

  if (request.method === 'GET') {
    return json(200, { enabled: !!(redis && vapid), publicKey: vapid?.publicKey ?? null, rehearsal: deployment() !== 'production' });
  }
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' }, { Allow: 'GET, POST' });

  const text = await readBody(request);
  if (text === null) return json(413, { error: 'Too large' });
  const body = parseJson(text);
  if (!body) return json(400, { error: 'Not JSON' });
  if (!redis || !vapid) return json(503, { error: 'Alerts are not set up yet.' });
  const db = createRedis(redis);
  const send = webPushSender(vapid);

  if (CLOCK_ACTIONS.includes(String(body.action))) {
    const qstash = qstashConfig();
    // Only the live site acts on the clock, and only with a valid signature
    if (deployment() !== 'production' || !qstash) return json(404, { error: 'Not available' });
    if (!verifySignature(request.headers.get('upstash-signature'), text, CLOCK_URL, qstash.signingKeys)) {
      return json(401, { error: 'Bad signature' });
    }
    return clockAction(body, clockDeps(db, qstash, send));
  }

  // A browser may only call from this site's own pages
  const self = new URL(request.url).origin;
  const from = request.headers.get('origin');
  if (from && from !== self) return json(403, { error: 'Not allowed' });

  const response = await fanAction(body, { redis: db, send, now: () => new Date(), deployment: deployment(), origin: self });
  // The first fan to turn alerts on also sets the alarm clock (live site only)
  const qstash = qstashConfig();
  if (body.action === 'save' && response.ok && deployment() === 'production' && qstash) {
    await setClock(db, qstash).catch(err => console.error('Could not set the alarm clock', err));
  }
  return response;
}

export async function handleCron(request: Request): Promise<Response> {
  const secret = cronSecret();
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  if (!secret || !sameSecret(given, secret)) return json(401, { error: 'Not allowed' });

  const redis = redisConfig();
  const vapid = vapidConfig();
  const qstash = qstashConfig();
  if (deployment() !== 'production' || !redis || !vapid || !qstash) return json(200, { ok: false, reason: 'not set up' });

  const db = createRedis(redis);
  await db.cmd('DEL', 'clock:set');
  await setClock(db, qstash);
  return json(200, { ok: true, clock: 'set', ...(await plan(clockDeps(db, qstash, webPushSender(vapid)))) });
}
