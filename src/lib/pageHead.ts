/**
 * The game page's head tags, and the build step that writes them into its own HTML file.
 *
 * Every page used to be served index.html, so link previews, Bing and other readers that don't run
 * JavaScript saw the home page's title and address on /lights-out. The build now also writes
 * dist/lights-out.html (vite.config.ts), and vercel.json serves it at /lights-out.
 * No DOM here: vite.config.ts runs this in Node at build time.
 */

/** Same as GAME_PATH in routes.ts (a test checks); routes.ts reads `window`, which the build can't load. */
export const GAME_PAGE_PATH = '/lights-out';

export const GAME_TITLE = 'F1 Reaction Time Test: Lights Out Start · GPCountdown';
export const GAME_DESCRIPTION =
  'Five red lights, then lights out. Test your reaction time like an F1 race start, then share your result.';

/** Escapes text for an HTML attribute or element. */
function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Replaces exactly one match, or fails the build: a quiet miss would serve the home page's tags. */
function swap(html: string, pattern: RegExp, replacement: string, what: string): string {
  const matches = html.match(new RegExp(pattern.source, 'g'));
  if (!matches || matches.length !== 1) {
    throw new Error(`game page HTML: expected one ${what} in index.html, found ${matches?.length ?? 0}`);
  }
  return html.replace(pattern, () => replacement);
}

/** The built index.html with the game page's title, description, address and structured data. */
export function gamePageHtml(indexHtml: string, siteUrl: string): string {
  const site = siteUrl.replace(/\/+$/, '');
  const url = `${site}${GAME_PAGE_PATH}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Lights Out Reaction Test',
    url,
    description: GAME_DESCRIPTION,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    isPartOf: { '@type': 'WebSite', name: 'GPCountdown', url: `${site}/` },
  };

  let html = indexHtml;
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${esc(GAME_TITLE)}</title>`, 'title');
  html = swap(html, /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${esc(GAME_DESCRIPTION)}" />`, 'description');
  html = swap(html, /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${esc(url)}" />`, 'canonical');
  html = swap(html, /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${esc(GAME_TITLE)}" />`, 'og:title');
  html = swap(html, /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${esc(GAME_DESCRIPTION)}" />`, 'og:description');
  html = swap(html, /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${esc(url)}" />`, 'og:url');
  html = swap(html, /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`, 'structured data');
  return html;
}
