/**
 * Sending one alert to one device, through the web-push library (it does the encryption
 * Apple and Google require). The message uses Apple's Declarative Web Push format, which iPhones
 * on iOS 18.4+ show by themselves; the service worker shows it on everything else.
 */
import webpush from 'web-push';
import type { VapidConfig } from './env.js';
import type { PushKeys } from './validate.js';

export interface Notice {
  title: string;
  body: string;
  /** where tapping it goes: a page of this site */
  url: string;
  /** a newer alert with the same tag replaces an older one still on screen */
  tag: string;
  /** seconds the push service may keep trying (a reminder is useless once the session started) */
  ttl: number;
  urgency: 'normal' | 'high';
}

/** The message as sent. Pure. */
export function payload(n: Notice): string {
  return JSON.stringify({
    web_push: 8030,
    notification: { title: n.title, body: n.body, navigate: n.url, tag: n.tag, silent: false },
  });
}

export type SendOutcome = 'sent' | 'gone' | 'failed';
export interface Device { endpoint: string; keys: PushKeys }
export type SendFn = (device: Device, notice: Notice) => Promise<SendOutcome>;

export function webPushSender(vapid: VapidConfig): SendFn {
  return async (device, notice) => {
    try {
      await webpush.sendNotification({ endpoint: device.endpoint, keys: device.keys }, payload(notice), {
        TTL: notice.ttl,
        urgency: notice.urgency,
        timeout: 10_000,
        vapidDetails: { subject: vapid.subject, publicKey: vapid.publicKey, privateKey: vapid.privateKey },
      });
      return 'sent';
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      // 404/410: this device dropped the subscription (alerts off in Settings, app removed)
      if (status === 404 || status === 410) return 'gone';
      console.warn(`Push failed (${status ?? 'no answer'}) at ${new URL(device.endpoint).hostname}`);
      return 'failed';
    }
  };
}

export interface SendReport { sent: number; gone: number; failed: number }

/**
 * Sends to many devices, a few at a time. Devices whose subscription is gone are passed to
 * `onGone` (which deletes them). `noticeFor` returns null to skip a device.
 */
export async function sendToMany<T extends Device>(
  devices: T[],
  noticeFor: (device: T) => Notice | null,
  send: SendFn,
  onGone: (device: T) => Promise<void>,
  concurrency = 20,
): Promise<SendReport> {
  const report: SendReport = { sent: 0, gone: 0, failed: 0 };
  let next = 0;
  const worker = async () => {
    while (next < devices.length) {
      const device = devices[next++];
      const notice = noticeFor(device);
      if (!notice) continue;
      const outcome = await send(device, notice);
      report[outcome]++;
      if (outcome === 'gone') await onGone(device).catch(err => console.warn('Could not delete a gone subscription', err));
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, devices.length) }, worker));
  return report;
}
