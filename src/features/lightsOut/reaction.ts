/** Lights-out reaction test: pure helpers (no clock, no storage access). */

export const LIGHTS = 5;
/** One more red light every second, as at a real race start */
export const LIGHT_STEP_MS = 1000;
/** After the fifth light, the lights go out after a random hold in this range */
export const HOLD_MIN_MS = 200;
export const HOLD_MAX_MS = 3000;

export const BEST_KEY = 'gpcountdown.lightsOut.best';

/** A random hold between HOLD_MIN_MS and HOLD_MAX_MS; `rand` returns 0 ≤ x < 1. */
export function randomHold(rand: () => number = Math.random): number {
  const r = Math.min(Math.max(rand(), 0), 1);
  return Math.round(HOLD_MIN_MS + r * (HOLD_MAX_MS - HOLD_MIN_MS));
}

/** 231 → "0.231s" */
export function formatReaction(ms: number): string {
  return `${(Math.max(0, Math.round(ms)) / 1000).toFixed(3)}s`;
}

/** The saved best, or null when there is none or it doesn't look like a real time. */
export function parseBest(raw: string | null): number | null {
  if (raw === null || !/^\d{1,5}$/.test(raw)) return null;
  const ms = Number(raw);
  return ms >= 1 && ms <= 10_000 ? ms : null;
}

/** Milliseconds from lights out to the tap, never negative. */
export function reactionMs(lightsOutAt: number, tappedAt: number): number {
  return Math.max(0, Math.round(tappedAt - lightsOutAt));
}
