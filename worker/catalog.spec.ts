import { describe, expect, it } from 'vitest';

import { CatalogPages } from './catalog';

describe('CatalogPages', () => {
  const pages = new CatalogPages([
    { id: 445, name: 'garchomp' },
    { id: 386, name: 'deoxys' },
  ]);

  it('knows which slugs have a page', () => {
    expect(pages.has('garchomp')).toBe(true);
    expect(pages.has('garchomp-mega')).toBe(false);
  });

  it('maps an old numeric URL to the slug of the same page', () => {
    expect(pages.slugForId(386)).toBe('deoxys');
    expect(pages.slugForId(9999)).toBeUndefined();
  });
});
