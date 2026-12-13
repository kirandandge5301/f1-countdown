/** The "Full Send" card design as data, plus the pure helpers it needs. */
import type { Format } from './cardModel';

// Instagram's own buttons cover the top and bottom of a Story, so text keeps clear of them.
export const FORMATS: Record<Format, { w: number; h: number; safe: { x0: number; y0: number; x1: number; y1: number } }> = {
  story: { w: 1080, h: 1920, safe: { x0: 80, y0: 250, x1: 1000, y1: 1670 } },
  post: { w: 1080, h: 1350, safe: { x0: 80, y0: 80, x1: 1000, y1: 1270 } },
};

// Full red card. Small text is black (about 4.7:1 on the red); white is kept for large type only.
export const COLORS = {
  red: '#E10600',
  black: '#0A0A0A',
  white: '#FFFFFF',
  streak: 'rgba(0,0,0,0.07)',
  ghost: 'rgba(0,0,0,0.28)',
};

/** How far the big type leans (the "speed" slant), as a horizontal shift per pixel of height. */
export const SLANT = 0.21;
/** The big type is drawn narrower than the font, like a condensed racing face. */
export const SQUEEZE = 0.86;

export const SIZES: Record<Format, { hero: number; phrase: number; title: number; kerb: number }> = {
  story: { hero: 1150, phrase: 150, title: 76, kerb: 90 },
  post: { hero: 780, phrase: 104, title: 62, kerb: 50 },
};

export interface TextStyle {
  size: number;
  min: number;
  weight: number;
  maxLines: number;
  lineHeight: number;
  serif?: boolean;
  spacing?: number;
}

export const STYLES = {
  kicker: { size: 34, min: 28, weight: 800, maxLines: 2, lineHeight: 1.25, spacing: 6 },
  title: { size: 76, min: 48, weight: 400, maxLines: 2, lineHeight: 1.05, serif: true },
  tagline: { size: 54, min: 40, weight: 400, maxLines: 2, lineHeight: 1.1, serif: true },
  subjectName: { size: 72, min: 46, weight: 800, maxLines: 2, lineHeight: 1.02 },
  subjectTeam: { size: 44, min: 36, weight: 600, maxLines: 1, lineHeight: 1.2 },
  details: { size: 38, min: 32, weight: 600, maxLines: 2, lineHeight: 1.2 },
  stamp: { size: 30, min: 28, weight: 500, maxLines: 2, lineHeight: 1.2 },
  wordmark: { size: 32, min: 28, weight: 800, maxLines: 1, lineHeight: 1.2, spacing: 9 },
} satisfies Record<string, TextStyle>;

/**
 * The hero caption as shouted, stacked words: "days to lights out" → DAYS. / TO. / LIGHTS. OUT.
 * The last line is the white one. Past three words, words pair up so the stack stays short.
 */
export function shoutLines(caption: string): string[] {
  const words = caption
    .replace(/·/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(w => `${w.toUpperCase().replace(/[.,]+$/, '')}.`);
  if (words.length <= 3) return words;
  // Keep the last two words together as the punchline, then pair up from the front
  const lines = [words.slice(-2).join(' ')];
  const rest = words.slice(0, -2);
  while (rest.length > 2) lines.unshift(rest.splice(-2).join(' '));
  return [...rest, ...lines];
}
