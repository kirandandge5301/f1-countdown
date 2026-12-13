/**
 * The race data the alerts use, loaded with the site's own code and rules: Jolpica's race list
 * with OpenF1's session times (src/services/openf1.ts), and Kiran's race-weeks.json.
 */
import { parseContent, type Content } from '../src/features/playlist/content.js';
import { clearCache, fetchSeasonCalendar, getActiveSeason, type SeasonCalendar } from '../src/services/openf1.js';
import { SITE_URL } from './env.js';

export interface LoadedCalendar {
  season: number;
  calendar: SeasonCalendar;
}

/** The season the site shows now, loaded fresh (null if it can't be loaded: then nothing is sent). */
export async function loadCalendar(now: Date): Promise<LoadedCalendar | null> {
  clearCache(); // never a copy from an earlier call: times are checked right before sending
  const year = now.getUTCFullYear();
  const current = await fetchSeasonCalendar(year);
  const season = getActiveSeason(now, { [year]: current.weekends });
  const calendar = season === year ? current : await fetchSeasonCalendar(season);
  return calendar.status === 'unavailable' ? null : { season, calendar };
}

/** Kiran's editorial file, from the live site (null if it can't be loaded). */
export async function loadContent(): Promise<Content | null> {
  try {
    const resp = await fetch(`${SITE_URL}/content/race-weeks.json`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!resp.ok) return null;
    return parseContent(await resp.json()).content;
  } catch {
    return null;
  }
}
