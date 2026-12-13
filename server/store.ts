/**
 * Fans who turned alerts on: their push address, keys, choices and time zone. Nothing else
 * (no name, email or IP address). Turning alerts off deletes the record.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Prefs } from '../src/features/notifications/alerts.js';
import type { Redis } from './redis.js';
import type { PushKeys } from './validate.js';

export interface Subscriber {
  id: string;
  endpoint: string;
  keys: PushKeys;
  prefs: Prefs;
  /** IANA time zone, e.g. "Asia/Kolkata": the site's time zone choice on that device */
  tz: string;
  createdAt: string;
  updatedAt: string;
}

const ALL = 'subs';
const record = (id: string) => `sub:${id}`;

/** A short, stable id for a push address (the address itself is long). */
export function subscriberId(endpoint: string): string {
  return createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
}

/** Same secret, compared without leaking timing. */
export function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function getSubscriber(redis: Redis, id: string): Promise<Subscriber | null> {
  const raw = await redis.cmd<string | null>('GET', record(id));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Subscriber;
  } catch {
    return null;
  }
}

export async function putSubscriber(redis: Redis, sub: Subscriber): Promise<void> {
  await redis.pipeline([
    ['SET', record(sub.id), JSON.stringify(sub)],
    ['SADD', ALL, sub.id],
  ]);
}

export async function deleteSubscriber(redis: Redis, id: string): Promise<void> {
  await redis.pipeline([
    ['DEL', record(id)],
    ['SREM', ALL, id],
  ]);
}

/** Everyone, read in batches. Records that can't be read are skipped (and dropped from the list). */
export async function allSubscribers(redis: Redis): Promise<Subscriber[]> {
  const ids = (await redis.cmd<string[] | null>('SMEMBERS', ALL)) ?? [];
  const subs: Subscriber[] = [];
  const missing: string[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const batch = ids.slice(i, i + 200);
    const raws = (await redis.cmd<Array<string | null>>('MGET', ...batch.map(record))) ?? [];
    raws.forEach((raw, j) => {
      try {
        if (raw) subs.push(JSON.parse(raw) as Subscriber);
        else missing.push(batch[j]);
      } catch {
        missing.push(batch[j]);
      }
    });
  }
  if (missing.length > 0) await redis.pipeline(missing.map(id => ['SREM', ALL, id]));
  return subs;
}
