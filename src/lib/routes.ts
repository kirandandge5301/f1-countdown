/** The site's pages. Everything is one app; /store is the only page besides the home page. */
export const STORE_PATH = '/store';

/** True on the store page (also with a trailing slash). */
export function isStorePage(pathname: string = window.location.pathname): boolean {
  return pathname.replace(/\/+$/, '') === STORE_PATH;
}
