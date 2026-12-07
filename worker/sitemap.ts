import { SITE_ORIGIN, MOVE_PAGE_PATH, POKEMON_PAGE_PATH } from '../src/app/core/seo/seo-text';

import { CatalogIndex } from './catalog';
import { STATIC_PAGES } from './routing';

/**
 * The sitemap: the static pages, then one URL per species and per move. Without `lastmod`,
 * `changefreq` or `priority`: the catalog has no reliable change dates, and search engines
 * ignore the other two.
 */
export function buildSitemap(index: CatalogIndex): string {
  const paths = [
    ...STATIC_PAGES,
    ...index.pokemon.map((entry) => `${POKEMON_PAGE_PATH}${entry.name}`),
    ...index.moves.map((entry) => `${MOVE_PAGE_PATH}${entry.name}`),
  ];
  const urls = paths.map((path) => `  <url><loc>${escapeXml(SITE_ORIGIN + path)}</loc></url>`);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
