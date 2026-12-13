/**
 * /api/next-race: one small JSON about the next race weekend, for the alerts now and for apps
 * and widgets later. Same sources and rules as the site (Jolpica race list, OpenF1 session
 * times, cancelled sessions left out). No editorial content. Times are UTC (ISO 8601);
 * `generatedAt` says how fresh it is, so a reader can label an old copy instead of showing it as live.
 */
import { getHeroState, getSessionDisplayName, type Session } from '../src/services/openf1.js';
import type { LoadedCalendar } from './data.js';

const iso = (value: string) => new Date(value).toISOString();
const session = (s: Session) => ({ name: getSessionDisplayName(s), start: iso(s.date_start), end: s.date_end ? iso(s.date_end) : null });

export function nextRaceJson(now: Date, loaded: LoadedCalendar | null) {
  const base = { version: 1, generatedAt: now.toISOString() };
  if (!loaded) return { ...base, status: 'error' as const, error: "The race calendar couldn't be loaded. Try again later." };

  const { season, calendar } = loaded;
  const hero = getHeroState(now, { year: season, weekends: calendar.weekends, status: calendar.status });
  const about = {
    season,
    calendar: { source: calendar.source, status: calendar.status, totalRounds: calendar.totalRounds },
  };
  if (hero.kind === 'complete') return { ...base, status: 'season-complete' as const, ...about, nextSeason: hero.nextYear };
  if (hero.kind !== 'race') return { ...base, status: 'none' as const, ...about };

  const w = hero.next.race;
  return {
    ...base,
    status: 'ok' as const,
    ...about,
    race: {
      round: w.round,
      name: w.meeting.meeting_name,
      location: w.meeting.location,
      country: w.meeting.country_name,
      isSprint: w.isSprint,
      /** true: times from Jolpica's schedule only, to be confirmed closer to the date */
      provisional: !!w.provisional,
      sessions: hero.next.allSessions.map(session),
    },
    nextSession: hero.next.nextSession ? session(hero.next.nextSession) : null,
    liveSession: hero.next.liveSession ? session(hero.next.liveSession) : null,
  };
}
