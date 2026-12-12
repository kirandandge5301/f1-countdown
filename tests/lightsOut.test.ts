import { expect, it } from 'vitest';
import { formatReaction, HOLD_MAX_MS, HOLD_MIN_MS, parseBest, randomHold, reactionMs } from '@/features/lightsOut/reaction';
import { buildReactionCard, cardFileName } from '@/features/share/cardModel';
import { caption, shareLink, xCaption } from '@/features/share/share';
import { at } from './helpers';

it('the hold after the fifth light stays in range', () => {
  expect(randomHold(() => 0)).toBe(HOLD_MIN_MS);
  expect(randomHold(() => 0.999999)).toBeLessThanOrEqual(HOLD_MAX_MS);
  expect(randomHold(() => 0.5)).toBe(1600);
  for (let i = 0; i < 200; i++) {
    const h = randomHold();
    expect(h).toBeGreaterThanOrEqual(HOLD_MIN_MS);
    expect(h).toBeLessThanOrEqual(HOLD_MAX_MS);
  }
});

it('times', () => {
  expect(formatReaction(231)).toBe('0.231s');
  expect(formatReaction(1045.6)).toBe('1.046s');
  expect(reactionMs(1000, 1231.4)).toBe(231);
  expect(reactionMs(1000, 990)).toBe(0);
});

it('a saved best is only trusted when it looks like a real time', () => {
  expect(parseBest('198')).toBe(198);
  expect(parseBest(null)).toBeNull();
  expect(parseBest('0')).toBeNull();
  expect(parseBest('-5')).toBeNull();
  expect(parseBest('abc')).toBeNull();
  expect(parseBest('99999')).toBeNull();
  expect(parseBest('1e3')).toBeNull();
});

const card = (ms: number, previousBest: number | null) =>
  buildReactionCard({ ms, previousBest, now: at('2026-12-12T04:30:00Z'), timezone: 'Asia/Kolkata', siteUrl: 'https://gpcountdown.com' });

it('reaction card', () => {
  expect(card(231, null)).toMatchObject({
    type: 'reaction', round: null, kicker: 'LIGHTS-OUT REACTION TEST', title: 'Lights out.',
    hero: '0.231s', heroCaption: 'reaction time', details: [], url: 'gpcountdown.com',
    stamp: 'Played 12 Dec · 10:00 India (GMT+5:30)',
  });
  expect(card(198, 231).details).toEqual(['New personal best']);
  expect(card(250, 231).details).toEqual(['Personal best 0.231s']);
  expect(cardFileName(card(231, null), 'story')).toBe('gpcountdown-reaction-story.png');
});

it('reaction captions and link', () => {
  expect(caption(card(231, null))).toBe('My lights-out reaction time: 0.231s. Can you beat it? #F1');
  expect(xCaption(card(231, null))).toBe('My lights-out reaction time: 0.231s 🚦 Can you beat it? #F1');
  expect(shareLink('https://gpcountdown.com', card(231, null))).toBe('https://gpcountdown.com/#lights-out');
});
