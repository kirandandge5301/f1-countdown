/**
 * Clock times in a fan's own time zone (Intl only, no library). Pure.
 */
import { QUIET_FROM_HOUR, QUIET_UNTIL_HOUR } from '../src/features/notifications/alerts.js';

interface Parts { year: number; month: number; day: number; hour: number; minute: number; second: number }

function parts(at: number, timeZone: string): Parts {
  const list = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(at));
  const get = (type: string) => Number(list.find(p => p.type === type)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}

/** How far the zone's clock is ahead of UTC at that moment (ms). */
function offset(at: number, timeZone: string): number {
  const p = parts(at, timeZone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at / 1000) * 1000;
}

/** The moment it is `hour`:00 on that calendar day in that zone. */
export function zonedTime(year: number, month: number, day: number, hour: number, timeZone: string): number {
  const wall = Date.UTC(year, month - 1, day, hour);
  let guess = wall;
  for (let i = 0; i < 3; i++) guess = wall - offset(guess, timeZone);
  return guess;
}

export function localHour(at: number, timeZone: string): number {
  return parts(at, timeZone).hour;
}

/** 22:00 to 08:00 the fan's time: results and the playlist wait. */
export function inQuietHours(at: number, timeZone: string): boolean {
  const hour = localHour(at, timeZone);
  return hour >= QUIET_FROM_HOUR || hour < QUIET_UNTIL_HOUR;
}

/** The first `hour`:00 in that zone at or after `from`. */
export function nextLocalHour(from: number, timeZone: string, hour: number): number {
  const p = parts(from, timeZone);
  const today = zonedTime(p.year, p.month, p.day, hour, timeZone);
  if (today >= from) return today;
  const tomorrow = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  return zonedTime(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, tomorrow.getUTCDate(), hour, timeZone);
}

/**
 * When the playlist alert goes out in a time zone: 09:00 local on the drop's day (the date
 * written in race-weeks.json), or the drop itself if that is later (New Zealand: 09:00 Friday
 * comes before the 05:00 IST drop). If that lands at night, 09:00 the next morning.
 */
export function playlistSendTime(dropAt: string, timeZone: string): number {
  const drop = Date.parse(dropAt);
  const [year, month, day] = dropAt.slice(0, 10).split('-').map(Number);
  const at = Math.max(zonedTime(year, month, day, 9, timeZone), drop);
  return inQuietHours(at, timeZone) ? nextLocalHour(at, timeZone, 9) : at;
}
