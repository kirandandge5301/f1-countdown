/**
 * The browser side of race alerts: whether this device can get them, turning them on and off,
 * and the choices last saved from this device. The server side is /api/push (server/).
 */
import { parsePrefs, type Prefs } from './alerts';

export type Support =
  | 'ready'        // push works here
  | 'install'      // iPhone or iPad in a browser tab: add to the Home Screen first
  | 'update-ios'   // opened from the Home Screen, but iOS is older than 16.4
  | 'unsupported'; // this browser can't show alerts

export function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** Opened from the Home Screen as an app (not in a browser tab). */
export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function pushSupport(): Support {
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIos()) {
    if (!isStandalone()) return 'install';
    return can ? 'ready' : 'update-ios';
  }
  return can ? 'ready' : 'unsupported';
}

export interface PushConfig {
  publicKey: string;
  /** preview copies of the site: the "Rehearse a race weekend" button */
  rehearsal: boolean;
}

/** null when alerts aren't set up here (or the server can't be reached). */
export async function loadConfig(): Promise<PushConfig | null> {
  try {
    const resp = await fetch('/api/push', { cache: 'no-store' });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { enabled?: unknown; publicKey?: unknown; rehearsal?: unknown };
    return json.enabled === true && typeof json.publicKey === 'string'
      ? { publicKey: json.publicKey, rehearsal: json.rehearsal === true }
      : null;
  } catch {
    return null;
  }
}

/** The service worker, once it is running (null if it doesn't start within a few seconds). */
export async function workerReady(ms = 6000): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>(resolve => setTimeout(() => resolve(null), ms)),
  ]);
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=');
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/**
 * Asks the browser for a push subscription; the first time, this shows the permission question.
 * Call it straight from the tap, with nothing awaited before it (an iPhone rule).
 */
export function subscribe(registration: ServiceWorkerRegistration, publicKey: string): Promise<PushSubscription> {
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
}

export interface ApiResult<T = unknown> {
  ok: boolean;
  status: number;
  error?: string;
  data?: T;
}

async function post<T>(action: string, payload: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const resp = await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    });
    const json = (await resp.json().catch(() => ({}))) as { error?: string } & T;
    return { ok: resp.ok, status: resp.status, error: json.error, data: json };
  } catch {
    return { ok: false, status: 0, error: "Couldn't reach GPCountdown. Check your connection and try again." };
  }
}

/** The device's proof that it is itself: its push address and secret. */
function owner(sub: PushSubscription): Record<string, unknown> {
  const json = sub.toJSON();
  return { endpoint: json.endpoint, auth: json.keys?.auth };
}

export const saveChoices = (sub: PushSubscription, prefs: Prefs, tz: string) =>
  post<{ created?: boolean }>('save', { subscription: sub.toJSON(), prefs, tz });
export const loadChoices = (sub: PushSubscription) => post<{ prefs?: unknown; tz?: unknown }>('get', owner(sub));
export const deleteChoices = (sub: PushSubscription) => post('delete', owner(sub));
export const sendTest = (sub: PushSubscription) => post('test', owner(sub));
export const rehearse = (sub: PushSubscription) => post<{ sent?: number }>('rehearse', owner(sub));

// What this device last saved, so the bell can show "on" and a time zone change can be passed on.
const STORAGE_KEY = 'gpcountdown-alerts-v1';

export interface Saved {
  endpoint: string;
  prefs: Prefs;
  tz: string;
}

export function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { endpoint?: unknown; prefs?: unknown; tz?: unknown };
    const prefs = parsePrefs(data.prefs);
    return typeof data.endpoint === 'string' && typeof data.tz === 'string' && prefs
      ? { endpoint: data.endpoint, prefs, tz: data.tz }
      : null;
  } catch {
    return null;
  }
}

export function storeSaved(saved: Saved | null): void {
  try {
    if (saved) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage blocked: the bell just won't remember
  }
  window.dispatchEvent(new Event('gpcountdown-alerts'));
}
