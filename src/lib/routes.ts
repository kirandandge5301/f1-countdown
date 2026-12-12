/** The site's pages. Everything is one app; the store and the game have their own addresses. */
export const STORE_PATH = '/store';
export const GAME_PATH = '/lights-out';

export type Page = 'home' | 'store' | 'game';

/** Which page an address is (with or without a trailing slash). */
export function pageFor(pathname: string = window.location.pathname): Page {
  const path = pathname.replace(/\/+$/, '');
  if (path === STORE_PATH) return 'store';
  if (path === GAME_PATH) return 'game';
  return 'home';
}

/** True on the store page (also with a trailing slash). */
export function isStorePage(pathname: string = window.location.pathname): boolean {
  return pageFor(pathname) === 'store';
}

/**
 * Old share links pointed at the game on the home page (/#lights-out). They now open the game's own page.
 * Returns the address to show instead, or null when nothing needs to change.
 */
export function movedAddress(pathname: string, hash: string): string | null {
  return pageFor(pathname) === 'home' && hash === '#lights-out' ? GAME_PATH : null;
}
