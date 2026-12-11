import type { CSSProperties } from 'react';

/**
 * When a scroll reveal starts: as soon as the top of the element is a little way up
 * from the bottom of the screen (works the same for short and very tall elements).
 */
export const REVEAL_TRIGGER = { threshold: 0, rootMargin: '0px 0px -12% 0px' };

/**
 * An element's place in a reveal stagger, as an inline style. The timing itself is in
 * index.css (60ms a step, at most 5 steps).
 */
export function revealOrder(order: number): CSSProperties {
  return { '--reveal-i': order } as CSSProperties;
}
