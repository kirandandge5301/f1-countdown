/**
 * Race results from Jolpica (the site's source for results). null = the request failed or the
 * answer looked wrong; [] = Jolpica answered but hasn't published the race yet.
 */
const JOLPICA_ROOT = 'https://api.jolpi.ca/ergast/f1';

export interface ResultRow {
  position: number;
  name: string;
  team: string;
}

interface RawResult {
  position?: string;
  Driver?: { givenName?: string; familyName?: string };
  Constructor?: { name?: string };
}

export function parseResults(json: unknown): ResultRow[] | null {
  const races = (json as { MRData?: { RaceTable?: { Races?: unknown } } } | null)?.MRData?.RaceTable?.Races;
  if (!Array.isArray(races)) return null;
  const rows = ((races[0] as { Results?: RawResult[] } | undefined)?.Results ?? [])
    .map(r => ({
      position: Number(r.position),
      name: [r.Driver?.givenName, r.Driver?.familyName].filter(Boolean).join(' '),
      team: r.Constructor?.name ?? '',
    }))
    .filter(r => Number.isFinite(r.position) && r.name);
  return rows.sort((a, b) => a.position - b.position);
}

export async function fetchRaceResults(season: number, round: number): Promise<ResultRow[] | null> {
  try {
    const resp = await fetch(`${JOLPICA_ROOT}/${season}/${round}/results.json`, { headers: { Accept: 'application/json' } });
    if (!resp.ok) return null;
    return parseResults(await resp.json());
  } catch {
    return null;
  }
}
