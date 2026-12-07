import { MOVE_PAGE_PATH, POKEMON_PAGE_PATH } from '../src/app/core/seo/seo-text';

/** What a request path is, and so how the worker answers it. */
export type Route =
  /** A trailing slash, or capitals in a Pokédex path, on an otherwise valid path: redirect. */
  | { readonly kind: 'redirect'; readonly path: string }
  /** The sitemap, built from the catalog. */
  | { readonly kind: 'sitemap' }
  /** A Pokédex page for a species, by slug or by an old numeric id. */
  | { readonly kind: 'pokemon'; readonly slug: string }
  /** A Pokédex page for a move, by slug or by an old numeric id. */
  | { readonly kind: 'move'; readonly slug: string }
  /** A route the Angular app serves as it is. */
  | { readonly kind: 'app' }
  /** A file that doesn't exist (the path has an extension). */
  | { readonly kind: 'missing-file' }
  /** A page that doesn't exist: the app's not-found page, with a 404 status. */
  | { readonly kind: 'not-found' };

export const SITEMAP_PATH = '/sitemap.xml';

/** Pokédex pages without a parameter. Anything else under /pokedex is a detail page or unknown. */
const POKEDEX_PAGES = new Set([
  '/pokedex',
  '/pokedex/pokemon',
  '/pokedex/moves',
  '/pokedex/abilities',
  '/pokedex/items',
  '/pokedex/natures',
  '/pokedex/type-chart',
]);

/**
 * Top-level sections whose routes the app resolves itself (including its own not-found handling).
 * They sit behind sign-in or aren't meant for search, so the worker doesn't police their paths.
 */
const APP_SECTIONS = [
  '/team-builder',
  '/teams',
  '/auth',
  '/admin',
  '/profile',
  '/about',
  '/contact',
];

/** Pages listed in the sitemap besides the Pokédex detail pages. */
export const STATIC_PAGES: readonly string[] = [
  '/',
  '/team-builder/analysis',
  '/pokedex/pokemon',
  '/pokedex/moves',
  '/pokedex/abilities',
  '/pokedex/items',
  '/pokedex/natures',
  '/pokedex/type-chart',
  '/teams/shared-teams',
  '/about',
  '/contact',
];

export function classify(pathname: string): Route {
  if (pathname === SITEMAP_PATH) {
    return { kind: 'sitemap' };
  }

  const clean = cleanPath(pathname);
  if (clean !== pathname && isKnownPath(clean)) {
    return { kind: 'redirect', path: clean };
  }

  const detail = detailRoute(pathname);
  if (detail) {
    return detail;
  }
  if (pathname === '/' || POKEDEX_PAGES.has(pathname) || inAppSection(pathname)) {
    return { kind: 'app' };
  }
  if (lastSegment(pathname).includes('.')) {
    return { kind: 'missing-file' };
  }
  return { kind: 'not-found' };
}

function detailRoute(pathname: string): Route | null {
  for (const [prefix, kind] of [
    [POKEMON_PAGE_PATH, 'pokemon'],
    [MOVE_PAGE_PATH, 'move'],
  ] as const) {
    if (pathname.startsWith(prefix)) {
      const slug = pathname.slice(prefix.length);
      return /^[a-z0-9-]+$/.test(slug) ? { kind, slug } : null;
    }
  }
  return null;
}

/**
 * Without a trailing slash, and lowercased under /pokedex, where every segment is a slug. Other
 * sections may have case-sensitive parameters, so their case is left alone.
 */
function cleanPath(pathname: string): string {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
  return trimmed.startsWith('/pokedex') ? trimmed.toLowerCase() : trimmed;
}

function isKnownPath(pathname: string): boolean {
  const route = classify(pathname);
  return route.kind !== 'not-found' && route.kind !== 'missing-file';
}

function inAppSection(pathname: string): boolean {
  return APP_SECTIONS.some((section) => pathname === section || pathname.startsWith(`${section}/`));
}

function lastSegment(pathname: string): string {
  return pathname.slice(pathname.lastIndexOf('/') + 1);
}
