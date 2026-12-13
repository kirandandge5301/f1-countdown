/**
 * Checks on what browsers send us. Pure: no network, no clock.
 */

export interface PushKeys { p256dh: string; auth: string }
export interface PushSubscriptionInput { endpoint: string; keys: PushKeys }

/**
 * The push services browsers use (Apple, Google, Mozilla, Microsoft). Only these addresses are
 * accepted, so the server never sends requests anywhere else.
 */
const PUSH_HOSTS = [
  /(^|\.)push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
];

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1024) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && PUSH_HOSTS.some(h => h.test(url.hostname));
  } catch {
    return false;
  }
}

/** Decoded length of a base64url string, or -1 if it isn't one. */
function base64urlBytes(value: unknown): number {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+={0,2}$/.test(value)) return -1;
  const clean = value.replace(/=+$/, '');
  if (clean.length % 4 === 1) return -1;
  return Math.floor((clean.length * 3) / 4);
}

/** A browser's push subscription (its JSON form), or null if anything is off. */
export function parseSubscription(raw: unknown): PushSubscriptionInput | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { endpoint, keys } = raw as { endpoint?: unknown; keys?: unknown };
  if (!isPushEndpoint(endpoint) || typeof keys !== 'object' || keys === null) return null;
  const { p256dh, auth } = keys as { p256dh?: unknown; auth?: unknown };
  // p256dh: a P-256 public key (65 bytes); auth: a 16-byte secret
  if (base64urlBytes(p256dh) !== 65 || base64urlBytes(auth) !== 16) return null;
  return { endpoint, keys: { p256dh: p256dh as string, auth: auth as string } };
}

/** An IANA time zone name this server knows, e.g. "Asia/Kolkata". */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The owner's proof: the endpoint and its auth secret, which only that browser knows. */
export function parseOwner(raw: unknown): { endpoint: string; auth: string } | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { endpoint, auth } = raw as { endpoint?: unknown; auth?: unknown };
  if (!isPushEndpoint(endpoint) || base64urlBytes(auth) !== 16) return null;
  return { endpoint, auth: auth as string };
}
