/**
 * The alerts a fan can pick, how many each can send on one race weekend, and the limit of 6.
 * Pure, no imports: the site's bell panel and the server (api/, server/) both use it.
 */

export type AlertKey = 'practice' | 'sprint' | 'qualifying' | 'race15' | 'race60' | 'fastest' | 'result' | 'playlist';

export interface AlertInfo {
  key: AlertKey;
  label: string;
  detail: string;
  /** the most this alert can send on one race weekend (practice: 3 sessions) */
  perWeekend: number;
}

/** In the order the bell panel shows them. */
export const ALERTS: readonly AlertInfo[] = [
  { key: 'practice', label: 'Practice', detail: '15 min before each practice session', perWeekend: 3 },
  { key: 'sprint', label: 'Sprint', detail: '15 min before Sprint Qualifying and the Sprint', perWeekend: 2 },
  { key: 'qualifying', label: 'Qualifying', detail: '15 min before', perWeekend: 1 },
  { key: 'race15', label: 'Race', detail: '15 min before', perWeekend: 1 },
  { key: 'race60', label: 'Race day', detail: 'Lights out in 1 hour', perWeekend: 1 },
  { key: 'fastest', label: 'Fastest in qualifying', detail: 'Once the result is published', perWeekend: 1 },
  { key: 'result', label: 'Race result', detail: 'The podium, once it is published', perWeekend: 1 },
  { key: 'playlist', label: 'Friday playlist', detail: 'When the race-week playlist drops, from 9:00 your time', perWeekend: 1 },
];

export const ALERT_KEYS: readonly AlertKey[] = ALERTS.map(a => a.key);

/** The most alerts one fan can get on a race weekend. */
export const MAX_ALERTS_PER_WEEKEND = 6;

export type Prefs = Record<AlertKey, boolean>;

/** On unless the fan changes it: 5 alerts a weekend. */
export const DEFAULT_PREFS: Prefs = {
  practice: false,
  sprint: false,
  qualifying: true,
  race15: false,
  race60: true,
  fastest: true,
  result: true,
  playlist: true,
};

/** Alerts that wait for the morning when they would arrive at night (22:00 to 08:00 the fan's time). */
export const QUIET_ALERTS: readonly AlertKey[] = ['fastest', 'result', 'playlist'];
export const QUIET_FROM_HOUR = 22;
export const QUIET_UNTIL_HOUR = 8;

/** The most these choices can send on one race weekend. */
export function alertsPerWeekend(prefs: Prefs): number {
  return ALERTS.reduce((n, a) => n + (prefs[a.key] ? a.perWeekend : 0), 0);
}

/** Whether turning this alert on stays within the limit. */
export function canTurnOn(prefs: Prefs, key: AlertKey): boolean {
  return prefs[key] || alertsPerWeekend({ ...prefs, [key]: true }) <= MAX_ALERTS_PER_WEEKEND;
}

/** Choices sent to the server: every known alert as true/false, within the limit. Otherwise null. */
export function parsePrefs(raw: unknown): Prefs | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  if (Object.keys(input).some(k => !(ALERT_KEYS as readonly string[]).includes(k))) return null;
  const prefs = {} as Prefs;
  for (const key of ALERT_KEYS) {
    const value = input[key];
    if (typeof value !== 'boolean') return null;
    prefs[key] = value;
  }
  return alertsPerWeekend(prefs) <= MAX_ALERTS_PER_WEEKEND ? prefs : null;
}
