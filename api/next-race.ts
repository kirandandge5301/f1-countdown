/**
 * Vercel Function at /api/next-race: the next race weekend as one small JSON (server/nextRace.ts).
 * Cached for 5 minutes at Vercel's edge, so the race-data services are asked at most that often.
 */
import '../server/fetchAgent.js'; // first: Jolpica refuses Node's default User-Agent
import { loadCalendar } from '../server/data.js';
import { nextRaceJson } from '../server/nextRace.js';

export async function GET(): Promise<Response> {
  const now = new Date();
  const body = nextRaceJson(now, await loadCalendar(now).catch(() => null));
  const ok = body.status !== 'error';
  return new Response(JSON.stringify(body), {
    status: ok ? 200 : 503,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': ok ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' : 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
