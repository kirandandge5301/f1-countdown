/**
 * What a fan's browser can ask for: turn alerts on or change them, turn them off, send a test,
 * and (preview copies of the site only) a rehearsal of a race weekend's alerts.
 * Every change needs the device's own push address and secret, so nobody can change anyone else's.
 */
import { parsePrefs } from '../src/features/notifications/alerts.js';
import type { Deployment } from './env.js';
import { json } from './http.js';
import { rehearsalNotices, testNotice, welcomeNotice } from './messages.js';
import type { SendFn } from './push.js';
import type { Redis } from './redis.js';
import { deleteSubscriber, getSubscriber, putSubscriber, sameSecret, subscriberId, type Subscriber } from './store.js';
import { isTimeZone, parseOwner, parseSubscription } from './validate.js';

export interface FanDeps {
  redis: Redis;
  send: SendFn;
  now: () => Date;
  deployment: Deployment;
  /** this copy of the site's address: where tapping an alert goes */
  origin: string;
  /** pauses between rehearsal alerts (tests pass a no-op) */
  pause?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export async function fanAction(body: Record<string, unknown>, deps: FanDeps): Promise<Response> {
  switch (body.action) {
    case 'save':
      return save(body, deps);
    case 'get':
      return get(body, deps);
    case 'delete':
      return remove(body, deps);
    case 'test':
      return test(body, deps);
    case 'rehearse':
      return rehearse(body, deps);
    default:
      return json(400, { error: 'Unknown action' });
  }
}

/** Turn on, or change choices / time zone. The first time, a welcome alert proves the address works. */
async function save(body: Record<string, unknown>, deps: FanDeps): Promise<Response> {
  const sub = parseSubscription(body.subscription);
  const prefs = parsePrefs(body.prefs);
  if (!sub || !prefs || !isTimeZone(body.tz)) return json(400, { error: 'Something in the request was not right. Please try again.' });

  const id = subscriberId(sub.endpoint);
  const existing = await getSubscriber(deps.redis, id);
  if (existing && !sameSecret(existing.keys.auth, sub.keys.auth)) return json(403, { error: 'Not allowed' });

  const now = deps.now().toISOString();
  const record: Subscriber = {
    id,
    endpoint: sub.endpoint,
    keys: sub.keys,
    prefs,
    tz: body.tz,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  if (!existing) {
    const outcome = await deps.send(record, welcomeNotice(`${deps.origin}/`));
    if (outcome !== 'sent') {
      return json(422, { error: "Your phone's notification service didn't accept alerts. Please try again." });
    }
  }
  await putSubscriber(deps.redis, record);
  return json(200, { ok: true, created: !existing });
}

/** The device's own record, if the caller proves it is that device. */
async function owned(body: Record<string, unknown>, deps: FanDeps): Promise<Subscriber | Response> {
  const owner = parseOwner(body);
  if (!owner) return json(400, { error: 'Something in the request was not right.' });
  const sub = await getSubscriber(deps.redis, subscriberId(owner.endpoint));
  if (!sub) return json(404, { error: 'Alerts are not on for this device.' });
  if (!sameSecret(sub.keys.auth, owner.auth)) return json(403, { error: 'Not allowed' });
  return sub;
}

/** This device's choices, as saved on the server. */
async function get(body: Record<string, unknown>, deps: FanDeps): Promise<Response> {
  const sub = await owned(body, deps);
  if (sub instanceof Response) return sub;
  return json(200, { ok: true, prefs: sub.prefs, tz: sub.tz });
}

/** Turn off: the record is deleted at once. */
async function remove(body: Record<string, unknown>, deps: FanDeps): Promise<Response> {
  const sub = await owned(body, deps);
  if (sub instanceof Response) return sub.status === 404 ? json(200, { ok: true }) : sub;
  await deleteSubscriber(deps.redis, sub.id);
  return json(200, { ok: true });
}

/** At most one per `seconds` per device. */
async function allowed(deps: FanDeps, what: string, id: string, seconds: number): Promise<boolean> {
  return (await deps.redis.cmd<string | null>('SET', `throttle:${what}:${id}`, '1', 'NX', 'EX', seconds)) === 'OK';
}

async function test(body: Record<string, unknown>, deps: FanDeps): Promise<Response> {
  const sub = await owned(body, deps);
  if (sub instanceof Response) return sub;
  if (!(await allowed(deps, 'test', sub.id, 20))) return json(429, { error: 'Test sent. Wait a few seconds before the next one.' });
  const outcome = await deps.send(sub, testNotice(`${deps.origin}/`));
  if (outcome === 'gone') {
    await deleteSubscriber(deps.redis, sub.id);
    return json(410, { error: 'This device no longer accepts alerts. Turn them on again.' });
  }
  return outcome === 'sent' ? json(200, { ok: true }) : json(502, { error: "The test didn't go through. Please try again." });
}

/** Preview copies only: one of each alert, clearly marked "Test", a few seconds apart. */
async function rehearse(body: Record<string, unknown>, deps: FanDeps): Promise<Response> {
  if (deps.deployment === 'production') return json(404, { error: 'Not available' });
  const sub = await owned(body, deps);
  if (sub instanceof Response) return sub;
  if (!(await allowed(deps, 'rehearse', sub.id, 60))) return json(429, { error: 'A rehearsal is already on its way.' });
  const pause = deps.pause ?? wait;
  let sent = 0;
  for (const [i, notice] of rehearsalNotices(deps.now(), sub.tz, `${deps.origin}/`).entries()) {
    if (i > 0) await pause(3000);
    if ((await deps.send(sub, notice)) === 'sent') sent++;
  }
  return json(200, { ok: true, sent });
}
