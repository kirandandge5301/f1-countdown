/**
 * Which alerts a race calendar calls for, and when. Pure: the calendar comes from the site's own
 * code (Jolpica race list + OpenF1 session times, cancelled ones already left out).
 */
import type { AlertKey } from '../src/features/notifications/alerts.js';
import { getSessionDisplayName, sessionEndTime, type RaceWeekend, type SeasonCalendar, type Session } from '../src/services/openf1.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export interface Reminder {
  /** unique per session and lead time, e.g. "2027-r1-qualifying-15" */
  key: string;
  alert: AlertKey;
  season: number;
  round: number;
  race: string;
  /** "Qualifying", "Practice 1", "Sprint Qualifying", "Sprint", "Race" */
  session: string;
  /** OpenF1's own name, to find the same session again just before sending */
  sessionName: string;
  start: string;
  minutesBefore: number;
  /** when to send (ms) */
  at: number;
}

export interface ResultWatch {
  type: 'fastest' | 'result';
  key: string;
  season: number;
  round: number;
  race: string;
  /** start checking Jolpica (ms): 10 minutes after the session's end */
  from: number;
  /** stop checking (ms); a fastest-in-qualifying alert after the race has started is no use */
  until: number;
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Which choice a session's 15-minute reminder belongs to. */
export function alertFor(session: Session): AlertKey | null {
  const name = getSessionDisplayName(session);
  if (name.startsWith('Practice')) return 'practice';
  if (name === 'Sprint Qualifying' || name === 'Sprint') return 'sprint';
  if (name === 'Qualifying') return 'qualifying';
  if (name === 'Race') return 'race15';
  return null;
}

/**
 * Only races Jolpica lists (the site's rule for the calendar), with session times from OpenF1:
 * a weekend whose times come only from Jolpica's own schedule ("provisional") gets no reminders.
 */
function usableWeekends(calendar: Pick<SeasonCalendar, 'weekends' | 'source'>): RaceWeekend[] {
  if (calendar.source !== 'jolpica') return [];
  return calendar.weekends.filter(w => !w.meeting.is_cancelled && !w.provisional);
}

export function reminders(calendar: Pick<SeasonCalendar, 'weekends' | 'source'>, season: number): Reminder[] {
  const list: Reminder[] = [];
  for (const w of usableWeekends(calendar)) {
    for (const s of w.sessions) {
      const alert = alertFor(s);
      const start = Date.parse(s.date_start);
      if (s.is_cancelled || !alert || !Number.isFinite(start)) continue;
      const session = getSessionDisplayName(s);
      const base = { season, round: w.round, race: w.meeting.meeting_name, session, sessionName: s.session_name, start: new Date(start).toISOString() };
      list.push({ ...base, key: `${season}-r${w.round}-${slug(session)}-15`, alert, minutesBefore: 15, at: start - 15 * MINUTE });
      if (session === 'Race') {
        list.push({ ...base, key: `${season}-r${w.round}-race-60`, alert: 'race60', minutesBefore: 60, at: start - HOUR });
      }
    }
  }
  return list.sort((a, b) => a.at - b.at);
}

export function resultWatches(calendar: Pick<SeasonCalendar, 'weekends' | 'source'>, season: number): ResultWatch[] {
  const list: ResultWatch[] = [];
  for (const w of usableWeekends(calendar)) {
    const quali = w.sessions.find(s => s.session_name === 'Qualifying' && !s.is_cancelled);
    const race = w.sessions.find(s => s.session_name === 'Race' && !s.is_cancelled);
    const base = { season, round: w.round, race: w.meeting.meeting_name };
    if (quali) {
      const from = sessionEndTime(quali) + 10 * MINUTE;
      const until = race ? Date.parse(race.date_start) : from + 24 * HOUR;
      list.push({ ...base, type: 'fastest', key: `${season}-r${w.round}-fastest`, from, until });
    }
    if (race) {
      const from = sessionEndTime(race) + 10 * MINUTE;
      list.push({ ...base, type: 'result', key: `${season}-r${w.round}-result`, from, until: from + 24 * HOUR });
    }
  }
  return list;
}

/** The same session in a freshly loaded calendar (by round and OpenF1's session name). */
export function findSession(calendar: Pick<SeasonCalendar, 'weekends' | 'source'>, round: number, sessionName: string): Session | null {
  const weekend = usableWeekends(calendar).find(w => w.round === round);
  return weekend?.sessions.find(s => s.session_name === sessionName && !s.is_cancelled) ?? null;
}
