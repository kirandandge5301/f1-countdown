import { describe, expect, it } from 'vitest';
import { isStorePage, STORE_PATH, GAME_PATH, pageFor, movedAddress } from '@/lib/routes';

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
