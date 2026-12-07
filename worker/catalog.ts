import { MoveRead } from '../src/app/shared/interfaces/pokemon/move/move-read.interface';
import { PokemonRead } from '../src/app/shared/interfaces/pokemon/pokemon/pokemon-read.interface';

/** `GET /api/catalog/index`: every species and move with a Pokédex page. */
export interface CatalogIndex {
  readonly pokemon: readonly CatalogEntry[];
  readonly moves: readonly CatalogEntry[];
}

export interface CatalogEntry {
  readonly id: number;
  readonly name: string;
}

/** Slug lookups for one kind of page. */
export class CatalogPages {
  private readonly slugs: ReadonlySet<string>;
  private readonly slugById: ReadonlyMap<number, string>;

  constructor(entries: readonly CatalogEntry[]) {
    this.slugs = new Set(entries.map((entry) => entry.name));
    this.slugById = new Map(entries.map((entry) => [entry.id, entry.name]));
  }

  has(slug: string): boolean {
    return this.slugs.has(slug);
  }

  /** The slug of the page an old numeric URL pointed at, if there is one. */
  slugForId(id: number): string | undefined {
    return this.slugById.get(id);
  }
}

/** How long Cloudflare keeps the API's catalog answers; the catalog only changes on a re-seed. */
const API_CACHE_SECONDS = 3600;

/** The catalog index with its slug lookups built, ready for every request that needs them. */
export interface Catalog {
  readonly index: CatalogIndex;
  readonly pokemon: CatalogPages;
  readonly moves: CatalogPages;
}

/**
 * How long one worker instance reuses the catalog before asking the cache again. Parsing the
 * index and building the lookups is the most CPU a request can spend here, so it happens at most
 * once per instance in this window, not on every request.
 */
const CATALOG_MEMO_MS = 10 * 60 * 1000;

let memo: { readonly catalog: Catalog; readonly expires: number } | null = null;

/** The catalog, or `null` when the API can't be reached. */
export async function loadCatalog(apiOrigin: string): Promise<Catalog | null> {
  if (memo && memo.expires > Date.now()) {
    return memo.catalog;
  }
  const index = await getJson<CatalogIndex>(`${apiOrigin}/api/catalog/index`);
  if (!index) {
    return null;
  }
  const catalog: Catalog = {
    index,
    pokemon: new CatalogPages(index.pokemon),
    moves: new CatalogPages(index.moves),
  };
  memo = { catalog, expires: Date.now() + CATALOG_MEMO_MS };
  return catalog;
}

export function loadPokemon(apiOrigin: string, speciesSlug: string): Promise<PokemonRead | null> {
  return getJson<PokemonRead>(
    `${apiOrigin}/api/pokemon/species/${encodeURIComponent(speciesSlug)}`,
  );
}

export function loadMove(apiOrigin: string, slug: string): Promise<MoveRead | null> {
  return getJson<MoveRead>(`${apiOrigin}/api/moves/name/${encodeURIComponent(slug)}`);
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: API_CACHE_SECONDS, cacheEverything: true },
    });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}
