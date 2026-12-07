import { describe, expect, it } from 'vitest';

import { buildSitemap } from './sitemap';

describe('buildSitemap', () => {
  const xml = buildSitemap({
    pokemon: [{ id: 445, name: 'garchomp' }],
    moves: [{ id: 14, name: 'swords-dance' }],
  });

  it('lists the static pages and one URL per species and move', () => {
    expect(xml).toContain('<loc>https://pokemon-team-builder.com/pokedex/type-chart</loc>');
    expect(xml).toContain('<loc>https://pokemon-team-builder.com/pokedex/pokemon/garchomp</loc>');
    expect(xml).toContain('<loc>https://pokemon-team-builder.com/pokedex/moves/swords-dance</loc>');
  });

  it('is a well-formed urlset', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true);
  });
});
