import { describe, expect, it } from 'vitest';

import { classify } from './routing';

describe('classify', () => {
  it('sends Pokédex detail paths to the page handlers, by slug or old numeric id', () => {
    expect(classify('/pokedex/pokemon/garchomp')).toEqual({ kind: 'pokemon', slug: 'garchomp' });
    expect(classify('/pokedex/pokemon/445')).toEqual({ kind: 'pokemon', slug: '445' });
    expect(classify('/pokedex/moves/swords-dance')).toEqual({ kind: 'move', slug: 'swords-dance' });
  });

  it('lets the app serve its own pages', () => {
    for (const path of [
      '/',
      '/pokedex',
      '/pokedex/type-chart',
      '/team-builder/analysis',
      '/teams/s/abc',
      '/about',
    ]) {
      expect(classify(path)).toEqual({ kind: 'app' });
    }
  });

  it('answers 404 for pages that never existed, such as the old blog', () => {
    expect(classify('/blog/gen5-snivy')).toEqual({ kind: 'not-found' });
    expect(classify('/terms')).toEqual({ kind: 'not-found' });
    expect(classify('/pokedex/berries')).toEqual({ kind: 'not-found' });
    expect(classify('/pokedex/pokemon/garchomp/moves')).toEqual({ kind: 'not-found' });
  });

  it('answers a plain 404 for missing files', () => {
    expect(classify('/chunk-ABC123.js')).toEqual({ kind: 'missing-file' });
  });

  it('redirects trailing slashes and capitals in Pokédex paths to the canonical path', () => {
    expect(classify('/pokedex/pokemon/garchomp/')).toEqual({
      kind: 'redirect',
      path: '/pokedex/pokemon/garchomp',
    });
    expect(classify('/pokedex/pokemon/Garchomp')).toEqual({
      kind: 'redirect',
      path: '/pokedex/pokemon/garchomp',
    });
    expect(classify('/about/')).toEqual({ kind: 'redirect', path: '/about' });
  });

  it('leaves case alone outside the Pokédex, where parameters may be case-sensitive', () => {
    expect(classify('/teams/s/AbC')).toEqual({ kind: 'app' });
  });

  it('does not redirect a slash-ended path that would still not exist', () => {
    expect(classify('/blog/')).toEqual({ kind: 'not-found' });
  });

  it('recognises the sitemap', () => {
    expect(classify('/sitemap.xml')).toEqual({ kind: 'sitemap' });
  });
});
