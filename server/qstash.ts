/**
 * Upstash QStash, the alarm clock (plain fetch, no library): it calls /api/push back at an exact
 * minute, and every hour for the planner. Each call it makes carries a signature that is checked
 * here, so nobody else can make the site send alerts.
 */
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import type { QStashConfig } from './env.js';

/** Books a call back to /api/push at a moment, with this body. */
export type BookFn = (at: number, body: Record<string, unknown>, dedupeId: string) => Promise<void>;

export function qstashBooker(config: QStashConfig, destination: string): BookFn {
  return async (at, body, dedupeId) => {
    const resp = await fetch(`${config.url}/v2/publish/${destination}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
        'Upstash-Not-Before': String(Math.max(0, Math.floor(at / 1000))),
        'Upstash-Retries': '3',
        'Upstash-Deduplication-Id': dedupeId.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 200),
      },
      body: JSON.stringify(body),
    });
    if (!resp.ok) throw new Error(`QStash publish failed: ${resp.status} ${await resp.text().catch(() => '')}`);
  };
}

/** The hourly planner call (7 minutes past each hour, UTC). Creating it again just updates it. */
export async function ensureHourlyPlanner(config: QStashConfig, destination: string): Promise<void> {
  const resp = await fetch(`${config.url}/v2/schedules/${destination}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
      'Upstash-Cron': '7 * * * *',
      'Upstash-Schedule-Id': 'gpcountdown-planner',
      'Upstash-Retries': '2',
    },
    body: JSON.stringify({ action: 'plan' }),
  });
  if (!resp.ok) throw new Error(`QStash schedule failed: ${resp.status} ${await resp.text().catch(() => '')}`);
}

const b64url = (buf: Buffer) => buf.toString('base64url');

/**
 * Checks QStash's signature (a JWT signed with HMAC-SHA256 with the current or next signing
 * key) against the exact body and this endpoint's address. Pure apart from the clock.
 */
export function verifySignature(token: string | null, body: string, url: string, keys: string[], nowMs = Date.now()): boolean {
  if (!token) return false;
  const [header, claims, signature] = token.split('.');
  if (!header || !claims || !signature) return false;

  const signed = `${header}.${claims}`;
  const valid = keys.some(key => {
    const expected = Buffer.from(b64url(createHmac('sha256', key).update(signed).digest()));
    const given = Buffer.from(signature.replace(/=+$/, ''));
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
  if (!valid) return false;

  try {
    const head = JSON.parse(Buffer.from(header, 'base64url').toString('utf8')) as { alg?: string };
    const c = JSON.parse(Buffer.from(claims, 'base64url').toString('utf8')) as { iss?: string; sub?: string; exp?: number; nbf?: number; body?: string };
    const now = Math.floor(nowMs / 1000);
    const bodyHash = b64url(createHash('sha256').update(body).digest());
    return (
      head.alg === 'HS256' &&
      c.iss === 'Upstash' &&
      c.sub === url &&
      typeof c.exp === 'number' && now <= c.exp + 5 &&
      (typeof c.nbf !== 'number' || now >= c.nbf - 5) &&
      typeof c.body === 'string' && c.body.replace(/=+$/, '') === bodyHash
    );
  } catch {
    return false;
  }
}
