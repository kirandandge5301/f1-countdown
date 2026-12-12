import { useEffect } from 'react';

/** Height of the sticky header, so a section isn't hidden under it (matches the nav). */
export const HEADER_OFFSET = 80;

/** How long to keep following a section while the page above it fills in. */
const FOLLOW_MS = 4000;

/**
 * Lands a visit to /#section on that section. The browser can't do it alone here: some
 * sections (the lights-out game) appear only after their code loads, and the race data
 * above them arrives later and pushes them down. So this waits for the section, scrolls
 * to it, and keeps it in place for a few seconds, unless the visitor scrolls first.
 */
export function useLandOnHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;

    let done = false;
    const go = () => {
      if (done) return;
      const el = document.getElementById(id);
      if (!el) return;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET, behavior: 'auto' });
    };

    // Page size changes as sections and data come in; each change re-checks the spot
    const resize = new ResizeObserver(go);
    resize.observe(document.body);
    const userEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    const stop = () => {
      done = true;
      resize.disconnect();
      userEvents.forEach(type => window.removeEventListener(type, stop));
      window.clearTimeout(timer);
    };
    userEvents.forEach(type => window.addEventListener(type, stop, { passive: true }));
    const timer = window.setTimeout(stop, FOLLOW_MS);
    go();

    return stop;
  }, []);
}
