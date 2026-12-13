/**
 * Settings for the server code, read from Vercel's environment variables. Secrets live only
 * there (never in the repo); see docs/notifications/README.md for the list.
 */

/** The live site's address: links in notifications, and where the alarm clock calls. */
export const SITE_URL = (process.env.PUSH_SITE_URL || 'https://gpcountdown.com').replace(/\/+$/, '');

export type Deployment = 'production' | 'preview' | 'development';

/** Which copy of the site this is (Vercel sets VERCEL_ENV). */
export function deployment(): Deployment {
  const env = process.env.VERCEL_ENV;
  return env === 'production' || env === 'preview' ? env : 'development';
}

/** Production and preview share one free database, so each keeps its own keys. */
export function keyPrefix(): string {
  return `gp:${{ production: 'prod', preview: 'preview', development: 'dev' }[deployment()]}:`;
}

export interface RedisConfig { url: string; token: string }
export interface VapidConfig { publicKey: string; privateKey: string; subject: string }
export interface QStashConfig { url: string; token: string; signingKeys: string[] }

/** Upstash Redis (accepts the names Upstash shows and the ones Vercel's integration uses). */
export function redisConfig(): RedisConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

/** The push key pair. The subject tells Apple and Google who sends: the site's address. */
export function vapidConfig(): VapidConfig | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  return publicKey && privateKey ? { publicKey, privateKey, subject: SITE_URL } : null;
}

/** Upstash QStash, the alarm clock. Each region has its own address, token and signing keys. */
export function qstashConfig(): QStashConfig | null {
  const token = process.env.QSTASH_TOKEN;
  const signingKeys = [process.env.QSTASH_CURRENT_SIGNING_KEY, process.env.QSTASH_NEXT_SIGNING_KEY].filter((k): k is string => !!k);
  if (!token || signingKeys.length === 0) return null;
  return { url: (process.env.QSTASH_URL || 'https://qstash.upstash.io').replace(/\/+$/, ''), token, signingKeys };
}

/** Vercel sends this with its daily cron call. */
export function cronSecret(): string | null {
  return process.env.CRON_SECRET || null;
}
