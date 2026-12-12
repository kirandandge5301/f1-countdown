import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { gamePageHtml, GAME_TITLE, GAME_DESCRIPTION, GAME_PAGE_PATH } from '@/lib/pageHead';
import { GAME_PATH } from '@/lib/routes';

const SITE = 'https://gpcountdown.com';
// index.html as the build sees it once the site address is filled in
const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8').replaceAll('__SITE_URL__', SITE);

describe('game page HTML (served at /lights-out)', () => {
  const html = gamePageHtml(indexHtml, SITE);

  it('uses the same address as the app', () => {
    expect(GAME_PAGE_PATH).toBe(GAME_PATH);
  });

  it('has the game title and description in the tags previews read', () => {
    expect(html).toContain(`<title>${GAME_TITLE}</title>`);
    expect(html).toContain(`<meta name="description" content="${GAME_DESCRIPTION}" />`);
    expect(html).toContain(`<meta property="og:title" content="${GAME_TITLE}" />`);
    expect(html).toContain(`<meta property="og:description" content="${GAME_DESCRIPTION}" />`);
  });

  it('points canonical and og:url at /lights-out, not the home page', () => {
    expect(html).toContain('<link rel="canonical" href="https://gpcountdown.com/lights-out" />');
    expect(html).toContain('<meta property="og:url" content="https://gpcountdown.com/lights-out" />');
    expect(html).not.toContain('href="https://gpcountdown.com/" />');
    expect(html).not.toContain('og:url" content="https://gpcountdown.com/"');
  });

  it('describes the game as a web app that is part of the site', () => {
    const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const data = JSON.parse(block![1]);
    expect(data['@type']).toBe('WebApplication');
    expect(data.url).toBe('https://gpcountdown.com/lights-out');
    expect(data.isPartOf.url).toBe('https://gpcountdown.com/');
    expect(html.match(/application\/ld\+json/g)).toHaveLength(1);
  });

  it('keeps everything else, such as the preview image and the app script', () => {
    expect(html).toContain('<meta property="og:image" content="https://gpcountdown.com/og.png" />');
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('src="/src/main.tsx"');
  });

  it('fails the build instead of quietly serving the home tags', () => {
    expect(() => gamePageHtml(indexHtml.replace(/<link rel="canonical"[^>]*>/, ''), SITE)).toThrow(/canonical/);
  });
});

describe('served site settings (vercel.json)', () => {
  const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8'));

  it('serves the game page its own HTML file', () => {
    expect(config.rewrites).toContainEqual({ source: '/lights-out', destination: '/lights-out.html' });
  });

  it('tells search engines not to index the store, before any JavaScript runs', () => {
    expect(config.headers).toContainEqual({
      source: '/store',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
    });
  });
});
