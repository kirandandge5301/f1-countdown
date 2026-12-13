import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { isStorePage, STORE_PATH, GAME_PATH, PRIVACY_PATH, pageFor, movedAddress } from '@/lib/routes';

describe('privacy page route', () => {
  it('is /privacy, with or without a trailing slash, and Vercel serves the app there', () => {
    expect(PRIVACY_PATH).toBe('/privacy');
    expect(pageFor('/privacy')).toBe('privacy');
    expect(pageFor('/privacy/')).toBe('privacy');
    expect(pageFor('/privacy-policy')).toBe('home');
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
    expect(vercel.rewrites).toContainEqual({ source: '/privacy', destination: '/index.html' });
    expect(vercel.redirects).toContainEqual({ source: '/privacy/', destination: '/privacy', permanent: true });
  });

  it('is one of the pages the installed app can open offline', () => {
    expect(readFileSync('src/sw/sw.js', 'utf8')).toContain(`'${PRIVACY_PATH}'`);
  });
});

describe('store page route', () => {
  it('is /store', () => {
    expect(STORE_PATH).toBe('/store');
  });

  it('matches /store with or without a trailing slash', () => {
    expect(isStorePage('/store')).toBe(true);
    expect(isStorePage('/store/')).toBe(true);
  });

  it('does not match the home page or other paths', () => {
    expect(isStorePage('/')).toBe(false);
    expect(isStorePage('/stores')).toBe(false);
    expect(isStorePage('/store/item')).toBe(false);
  });
});

describe('game page route', () => {
  it('is /lights-out, with or without a trailing slash', () => {
    expect(GAME_PATH).toBe('/lights-out');
    expect(pageFor('/lights-out')).toBe('game');
    expect(pageFor('/lights-out/')).toBe('game');
    expect(pageFor('/')).toBe('home');
    expect(pageFor('/store')).toBe('store');
  });

  it('sends old /#lights-out links to the game page, and nothing else', () => {
    expect(movedAddress('/', '#lights-out')).toBe('/lights-out');
    expect(movedAddress('/', '#standings')).toBeNull();
    expect(movedAddress('/store', '#lights-out')).toBeNull();
    expect(movedAddress('/', '')).toBeNull();
  });
});
