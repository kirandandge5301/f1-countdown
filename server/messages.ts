/**
 * The words of every alert. Pure: the caller passes the facts (all from Jolpica / OpenF1 /
 * race-weeks.json, checked just before sending) and the fan's time zone.
 */
import type { Notice } from './push.js';

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** "Abu Dhabi Grand Prix" -> "Abu Dhabi GP" */
export function shortRaceName(name: string): string {
  return name.replace(/\bGrand Prix\b/, 'GP').trim();
}

/** "17:00" in the fan's time zone. */
export function clock(at: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '00';
  return `${get('hour')}:${get('minute')}`;
}

/** "Qualifying · Abu Dhabi GP starts in 15 min" */
export function sessionReminder(o: { session: string; race: string; start: Date; minutes: number; timeZone: string; url: string; tag: string }): Notice {
  return {
    title: `${o.session} · ${shortRaceName(o.race)} starts in ${o.minutes} min`,
    body: `${clock(o.start, o.timeZone)} your time`,
    url: o.url,
    tag: o.tag,
    ttl: o.minutes * MINUTE,
    urgency: 'high',
  };
}

/** "Lights out in 1 hour · Abu Dhabi GP" */
export function raceDayReminder(o: { race: string; start: Date; timeZone: string; url: string; tag: string }): Notice {
  return {
    title: `Lights out in 1 hour · ${shortRaceName(o.race)}`,
    body: `The race starts at ${clock(o.start, o.timeZone)} your time`,
    url: o.url,
    tag: o.tag,
    ttl: HOUR,
    urgency: 'high',
  };
}

/** "Fastest in qualifying: Lando Norris (McLaren), 1:22.207". Not "pole": grid penalties can move them. */
export function fastestNotice(o: { driver: string; team: string; lap: string; race: string; url: string; tag: string }): Notice {
  return {
    title: `Fastest in qualifying: ${o.driver} (${o.team})${o.lap ? `, ${o.lap}` : ''}`,
    body: `${shortRaceName(o.race)} · open GPCountdown to share the card`,
    url: o.url,
    tag: o.tag,
    ttl: 12 * HOUR,
    urgency: 'normal',
  };
}

/** "Max Verstappen wins the Abu Dhabi GP" / "Lando Norris P2, Charles Leclerc P3" */
export function resultNotice(o: { winner: string; second: string; third: string; race: string; url: string; tag: string }): Notice {
  return {
    title: `${o.winner} wins the ${shortRaceName(o.race)}`,
    body: `${o.second} P2, ${o.third} P3`,
    url: o.url,
    tag: o.tag,
    ttl: 12 * HOUR,
    urgency: 'normal',
  };
}

/** "This week's race-week playlist is out · 12 tracks" */
export function playlistNotice(o: { tracks: number; title: string; url: string; tag: string }): Notice {
  return {
    title: `This week's race-week playlist is out · ${o.tracks} ${o.tracks === 1 ? 'track' : 'tracks'}`,
    body: o.title,
    url: o.url,
    tag: o.tag,
    ttl: 24 * HOUR,
    urgency: 'normal',
  };
}

/** Sent once, when a device turns alerts on: it also proves the address works before we keep it. */
export function welcomeNotice(url: string): Notice {
  return {
    title: 'Alerts are on',
    body: "You'll only get the alerts you picked. Change them any time from the bell.",
    url,
    tag: 'welcome',
    ttl: 10 * MINUTE,
    urgency: 'normal',
  };
}

/** The "Send me a test" button. */
export function testNotice(url: string): Notice {
  return { title: 'Test alert', body: 'Alerts work on this device.', url, tag: 'test', ttl: 10 * MINUTE, urgency: 'normal' };
}

/** Marks a sample as a test, so it can never be mistaken for real race news. */
export function asTest(n: Notice): Notice {
  return { ...n, title: `Test · ${n.title}`, tag: `test-${n.tag}`, ttl: 10 * MINUTE };
}

/** Rehearsal (preview only): one of each alert, with made-up names that are clearly not real. */
export function rehearsalNotices(now: Date, timeZone: string, url: string): Notice[] {
  const race = 'Test Grand Prix';
  return [
    sessionReminder({ session: 'Qualifying', race, start: new Date(now.getTime() + 15 * 60_000), minutes: 15, timeZone, url, tag: 'q' }),
    raceDayReminder({ race, start: new Date(now.getTime() + 60 * 60_000), timeZone, url, tag: 'r60' }),
    fastestNotice({ driver: 'Driver One', team: 'Team One', lap: '1:23.456', race, url, tag: 'fastest' }),
    resultNotice({ winner: 'Driver One', second: 'Driver Two', third: 'Driver Three', race, url, tag: 'result' }),
    playlistNotice({ tracks: 12, title: 'Test playlist', url, tag: 'playlist' }),
  ].map(asTest);
}
