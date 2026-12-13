/**
 * /api/push. GET: whether alerts are set up here, and the public push key the browser needs.
 * POST: a fan's browser ({ action: save | delete | test | rehearse }).
 */
import { deployment, redisConfig, vapidConfig } from './env.js';
import { fanAction } from './fanActions.js';
import { json, parseJson, readBody } from './http.js';
import { webPushSender } from './push.js';
import { createRedis } from './redis.js';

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

  // A browser may only call from this site's own pages
  const self = new URL(request.url).origin;
  const from = request.headers.get('origin');
  if (from && from !== self) return json(403, { error: 'Not allowed' });

  if (!redis || !vapid) return json(503, { error: 'Alerts are not set up yet.' });
  return fanAction(body, {
    redis: createRedis(redis),
    send: webPushSender(vapid),
    now: () => new Date(),
    deployment: deployment(),
    origin: self,
  });
}
