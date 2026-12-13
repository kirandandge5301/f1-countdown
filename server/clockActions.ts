/**
 * What the alarm clock (QStash, signed) asks /api/push to do:
 * - plan:    every hour. Books the next 26 hours of alerts at their exact minutes.
 * - send:    a session reminder. Re-checks the session time first; sends only if it still holds.
 * - check:   is the qualifying / race result on Jolpica yet? If not, asks again in 10 minutes.
 * - deliver: a result or playlist alert for one time zone (its morning, or 9:00 for the playlist).
 * Every alert is marked as sent in the database first, so nothing goes out twice.
 */
import { ALERT_KEYS, QUIET_UNTIL_HOUR, type AlertKey } from '../src/features/notifications/alerts.js';
import type { Content } from '../src/features/playlist/content.js';
import { getSessionDisplayName } from '../src/services/openf1.js';
import type { QualifyingRow } from '../src/services/qualifying.js';
import type { LoadedCalendar } from './data.js';
import { json } from './http.js';
import { inQuietHours, nextLocalHour, playlistSendTime } from './localTime.js';
import { fastestNotice, playlistNotice, raceDayReminder, resultNotice, sessionReminder } from './messages.js';
import { sendToMany, type Notice, type SendFn, type SendReport } from './push.js';
import type { BookFn } from './qstash.js';
import type { Redis } from './redis.js';
import type { ResultRow } from './results.js';
import { findSession, reminders, resultWatches } from './schedule.js';
import { allSubscribers, deleteSubscriber, type Subscriber } from './store.js';

export interface ClockDeps {
  redis: Redis;
  send: SendFn;
  book: BookFn;
  now: () => Date;
  loadCalendar: (now: Date) => Promise<LoadedCalendar | null>;
  loadContent: () => Promise<Content | null>;
  fetchQualifying: (season: number, round: number) => Promise<QualifyingRow[] | null>;
  fetchResults: (season: number, round: number) => Promise<ResultRow[] | null>;
  /** the live site's address: where tapping an alert goes */
  siteUrl: string;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const HORIZON = 26 * HOUR; // the planner books this far ahead; it runs every hour
const CHECK_EVERY = 10 * MINUTE;
const SECONDS = (ms: number) => Math.max(1, Math.ceil(ms / 1000));

export async function clockAction(body: Record<string, unknown>, deps: ClockDeps): Promise<Response> {
  switch (body.action) {
    case 'plan':
      return json(200, await plan(deps));
    case 'send':
      return sendReminder(body, deps);
    case 'check':
      return check(body, deps);
    case 'deliver':
      return deliver(body, deps);
    default:
      return json(400, { error: 'Unknown action' });
  }
}

/** True only the first time (the mark lasts `ms`). */
async function first(redis: Redis, key: string, ms: number): Promise<boolean> {
  return (await redis.cmd<string | null>('SET', key, '1', 'NX', 'EX', SECONDS(ms))) === 'OK';
}

const isAlert = (v: unknown): v is AlertKey => typeof v === 'string' && (ALERT_KEYS as readonly string[]).includes(v);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length < 200 ? v : null);

async function fans(deps: ClockDeps, wants: (s: Subscriber) => boolean): Promise<Subscriber[]> {
  return (await allSubscribers(deps.redis)).filter(wants);
}

function sendAll(deps: ClockDeps, subs: Subscriber[], noticeFor: (s: Subscriber) => Notice | null): Promise<SendReport> {
  return sendToMany(subs, noticeFor, deps.send, s => deleteSubscriber(deps.redis, s.id));
}

// ---- plan ----

export async function plan(deps: ClockDeps) {
  const t = deps.now().getTime();
  const report = { reminders: 0, checks: 0, playlist: 0, calendar: false, fans: 0 };
  report.fans = (await deps.redis.cmd<number>('SCARD', 'subs')) ?? 0;
  if (report.fans === 0) return report; // nobody to tell: book nothing

  const loaded = await deps.loadCalendar(new Date(t));
  if (loaded) {
    report.calendar = true;
    const { season, calendar } = loaded;

    for (const r of reminders(calendar, season)) {
      if (r.at < t - MINUTE || r.at > t + HORIZON) continue;
      if (!(await first(deps.redis, `booked:${r.key}:${r.start}`, 8 * DAY))) continue;
      await deps.book(r.at, {
        action: 'send', key: r.key, season: r.season, round: r.round, sessionName: r.sessionName,
        start: r.start, minutesBefore: r.minutesBefore, alert: r.alert,
      }, `${r.key}-${r.start}`);
      report.reminders++;
    }

    for (const w of resultWatches(calendar, season)) {
      if (t > w.until || w.from > t + HORIZON) continue;
      if (await deps.redis.cmd<number>('EXISTS', `sent:${w.key}`)) continue;
      // A check is booked or ran in the last 30 minutes: the chain is alive
      if (await deps.redis.cmd<number>('EXISTS', `alive:${w.key}`)) continue;
      const at = Math.max(w.from, t);
      await deps.redis.cmd('SET', `alive:${w.key}`, '1', 'EX', SECONDS(at - t + 30 * MINUTE));
      await deps.book(at, {
        action: 'check', type: w.type, key: w.key, season: w.season, round: w.round, race: w.race, until: w.until, attempt: 1,
      }, `${w.key}-check-${Math.floor(at / CHECK_EVERY)}`);
      report.checks++;
    }
  }

  // Race-week playlists dropping soon: one alert per time zone, at 9:00 there
  const content = await deps.loadContent();
  let subs: Subscriber[] | null = null;
  for (const week of content?.weeks ?? []) {
    const p = week.playlist;
    if (week.kind !== 'race' || !p) continue;
    const drop = Date.parse(p.dropAt);
    if (drop > t + HORIZON || drop < t - DAY) continue;
    subs ??= await fans(deps, s => s.prefs.playlist);
    for (const tz of new Set(subs.map(s => s.tz))) {
      const at = playlistSendTime(p.dropAt, tz);
      if (at < t - MINUTE || at > t + HORIZON) continue;
      if (!(await first(deps.redis, `booked:playlist:${week.id}:${tz}:${p.dropAt}`, 3 * DAY))) continue;
      await deps.book(at, { action: 'deliver', kind: 'playlist', week: week.id, tz, dropAt: p.dropAt }, `playlist-${week.id}-${tz}`);
      report.playlist++;
    }
  }
  return report;
}

// ---- send (session reminders) ----

async function sendReminder(body: Record<string, unknown>, deps: ClockDeps): Promise<Response> {
  const key = str(body.key);
  const season = num(body.season);
  const round = num(body.round);
  const sessionName = str(body.sessionName);
  const booked = str(body.start);
  const minutesBefore = num(body.minutesBefore);
  const alert = body.alert;
  if (!key || season === null || round === null || !sessionName || !booked || (minutesBefore !== 15 && minutesBefore !== 60) || !isAlert(alert)) {
    return json(400, { error: 'Bad reminder' });
  }
  if (await deps.redis.cmd<number>('EXISTS', `sent:${key}`)) return json(200, { ok: true, already: true });

  // Right before sending: the session time again, from the sources (never a guess). The reminder
  // was booked from Jolpica's calendar, so without it now Jolpica didn't answer: the clock is told
  // to try again (QStash retries within a few minutes), and nothing is sent meanwhile.
  const now = deps.now();
  const t = now.getTime();
  const loaded = await deps.loadCalendar(now);
  if (!loaded || loaded.season !== season || loaded.calendar.source !== 'jolpica') {
    return json(503, { ok: false, retry: true, skipped: 'calendar not available' });
  }
  const session = findSession(loaded.calendar, round, sessionName);
  if (!session) return json(200, { ok: true, skipped: 'session no longer listed' });
  const start = Date.parse(session.date_start);

  if (Math.abs(start - Date.parse(booked)) > MINUTE) {
    // It moved: book the new time instead
    const startIso = new Date(start).toISOString();
    const at = start - minutesBefore * MINUTE;
    if (at > t && (await first(deps.redis, `booked:${key}:${startIso}`, 8 * DAY))) {
      await deps.book(at, { ...body, start: startIso }, `${key}-${startIso}`);
    }
    return json(200, { ok: true, skipped: 'time changed', start: startIso });
  }

  const left = Math.round((start - t) / MINUTE);
  if (left < minutesBefore - 6 || left > minutesBefore + 6) return json(200, { ok: true, skipped: 'not the right moment' });
  if (!(await first(deps.redis, `sent:${key}`, 14 * DAY))) return json(200, { ok: true, already: true });

  const race = loaded.calendar.weekends.find(w => w.round === round)?.meeting.meeting_name ?? '';
  const url = `${deps.siteUrl}/`;
  const subs = await fans(deps, s => s.prefs[alert]);
  const report = await sendAll(deps, subs, s => minutesBefore === 60
    ? raceDayReminder({ race, start: new Date(start), timeZone: s.tz, url, tag: key })
    : sessionReminder({ session: getSessionDisplayName(session), race, start: new Date(start), minutes: left, timeZone: s.tz, url, tag: key }));
  return json(200, { ok: true, ...report });
}

// ---- check (fastest in qualifying, race result) ----

/** The alert's words once Jolpica has the result; null while it hasn't. */
export function resultAlert(type: 'fastest' | 'result', rows: QualifyingRow[] | ResultRow[] | null, race: string, url: string, tag: string): Notice | null {
  if (!rows || rows.length === 0) return null;
  if (type === 'fastest') {
    const top = (rows as QualifyingRow[]).find(r => r.position === 1);
    if (!top) return null;
    return fastestNotice({ driver: `${top.firstName} ${top.lastName}`, team: top.team, lap: top.q3 || top.q2 || top.q1 || '', race, url, tag });
  }
  const [p1, p2, p3] = [1, 2, 3].map(n => (rows as ResultRow[]).find(r => r.position === n));
  if (!p1 || !p2 || !p3) return null;
  return resultNotice({ winner: p1.name, second: p2.name, third: p3.name, race, url, tag });
}

async function check(body: Record<string, unknown>, deps: ClockDeps): Promise<Response> {
  const type = body.type === 'fastest' || body.type === 'result' ? body.type : null;
  const key = str(body.key);
  const season = num(body.season);
  const round = num(body.round);
  const race = str(body.race);
  const until = num(body.until);
  const attempt = num(body.attempt) ?? 1;
  if (!type || !key || season === null || round === null || !race || until === null) return json(400, { error: 'Bad check' });

  const t = deps.now().getTime();
  if (await deps.redis.cmd<number>('EXISTS', `sent:${key}`)) return json(200, { ok: true, already: true });
  if (t > until) return json(200, { ok: true, skipped: 'too late' });

  const rows = type === 'fastest' ? await deps.fetchQualifying(season, round) : await deps.fetchResults(season, round);
  const notice = resultAlert(type, rows, race, `${deps.siteUrl}/`, key);
  if (!notice) {
    // Not published yet (or Jolpica didn't answer): ask again in 10 minutes
    const next = t + CHECK_EVERY;
    if (next <= until) {
      await deps.redis.cmd('SET', `alive:${key}`, '1', 'EX', SECONDS(CHECK_EVERY + 30 * MINUTE));
      await deps.book(next, { ...body, attempt: attempt + 1 }, `${key}-check-${Math.floor(next / CHECK_EVERY)}`);
    }
    return json(200, { ok: true, published: false });
  }

  if (!(await first(deps.redis, `sent:${key}`, 14 * DAY))) return json(200, { ok: true, already: true });
  // Kept for the fans who get it later, in their morning
  const notAfter = type === 'fastest' ? until : t + DAY;
  await deps.redis.cmd('SET', `event:${key}`, JSON.stringify({ notice, alert: type, notAfter }), 'EX', SECONDS(2 * DAY));

  const subs = await fans(deps, s => s.prefs[type]);
  const report = await sendAll(deps, subs.filter(s => !inQuietHours(t, s.tz)), () => notice);
  let later = 0;
  for (const tz of new Set(subs.filter(s => inQuietHours(t, s.tz)).map(s => s.tz))) {
    const at = nextLocalHour(t, tz, QUIET_UNTIL_HOUR);
    if (at > notAfter) continue; // by their morning the race has started: no use any more
    if (await first(deps.redis, `booked:${key}:${tz}`, 2 * DAY)) {
      await deps.book(at, { action: 'deliver', kind: 'event', key, tz }, `${key}-${tz}`);
      later++;
    }
  }
  return json(200, { ok: true, ...report, laterTimeZones: later });
}

// ---- deliver (one time zone) ----

async function deliver(body: Record<string, unknown>, deps: ClockDeps): Promise<Response> {
  const tz = str(body.tz);
  if (!tz) return json(400, { error: 'Bad delivery' });
  const t = deps.now().getTime();

  if (body.kind === 'event') {
    const key = str(body.key);
    if (!key) return json(400, { error: 'Bad delivery' });
    if (!(await first(deps.redis, `sent:${key}:${tz}`, 2 * DAY))) return json(200, { ok: true, already: true });
    const raw = await deps.redis.cmd<string | null>('GET', `event:${key}`);
    const stored = raw ? (JSON.parse(raw) as { notice: Notice; alert: AlertKey; notAfter: number }) : null;
    if (!stored || t > stored.notAfter) return json(200, { ok: true, skipped: 'no longer current' });
    const subs = await fans(deps, s => s.tz === tz && s.prefs[stored.alert] && !inQuietHours(t, s.tz));
    return json(200, { ok: true, ...(await sendAll(deps, subs, () => stored.notice)) });
  }

  if (body.kind === 'playlist') {
    const weekId = str(body.week);
    const dropAt = str(body.dropAt);
    if (!weekId || !dropAt) return json(400, { error: 'Bad delivery' });
    const content = await deps.loadContent();
    const week = content?.weeks.find(w => w.id === weekId && w.kind === 'race');
    const p = week?.playlist;
    // Re-checked: the playlist is still in the file, with the same drop time, and it is out
    if (!week || !p || p.dropAt !== dropAt || t < Date.parse(p.dropAt)) return json(200, { ok: true, skipped: 'playlist changed' });
    if (!(await first(deps.redis, `sent:playlist:${weekId}:${tz}`, 3 * DAY))) return json(200, { ok: true, already: true });
    const notice = playlistNotice({ tracks: p.tracks.length, title: p.title, url: `${deps.siteUrl}/#playlist`, tag: `playlist-${weekId}` });
    const subs = await fans(deps, s => s.tz === tz && s.prefs.playlist);
    return json(200, { ok: true, ...(await sendAll(deps, subs, () => notice)) });
  }

  return json(400, { error: 'Bad delivery' });
}
