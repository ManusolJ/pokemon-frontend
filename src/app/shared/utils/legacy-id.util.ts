/**
 * Pokédex detail pages used to be addressed by numeric id (`/pokedex/pokemon/445`) and are now
 * addressed by slug (`/pokedex/pokemon/garchomp`). A route parameter that is all digits is one of
 * those old links, still around in bookmarks and search results.
 */
export function isLegacyId(param: string): boolean {
  return /^\d+$/.test(param);
}
