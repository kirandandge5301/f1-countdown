import { describe, expect, it } from 'vitest';
import { isStorePage, STORE_PATH } from '@/lib/routes';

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
