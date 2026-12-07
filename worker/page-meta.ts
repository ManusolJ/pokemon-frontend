import { MoveRead } from '../src/app/shared/interfaces/pokemon/move/move-read.interface';
import { PokemonRead } from '../src/app/shared/interfaces/pokemon/pokemon/pokemon-read.interface';

import {
  moveTitle,
  pageTitle,
  SITE_ORIGIN,
  pokemonTitle,
  describeMove,
  MOVE_PAGE_PATH,
  pageDescription,
  describePokemon,
  POKEMON_PAGE_PATH,
} from '../src/app/core/seo/seo-text';

/** The head tags a Pokédex page needs before any JavaScript runs. */
export interface PageMeta {
  readonly title: string;
  readonly description: string;
  readonly canonical: string;
}

/** Same text the app sets in the browser (see `seo-text.ts`). */
export function pokemonMeta(slug: string, pokemon: PokemonRead): PageMeta {
  return {
    title: pageTitle(pokemonTitle(pokemon)),
    description: pageDescription(describePokemon(pokemon)),
    canonical: `${SITE_ORIGIN}${POKEMON_PAGE_PATH}${slug}`,
  };
}

export function moveMeta(slug: string, move: MoveRead): PageMeta {
  return {
    title: pageTitle(moveTitle(move)),
    description: pageDescription(describeMove(move)),
    canonical: `${SITE_ORIGIN}${MOVE_PAGE_PATH}${slug}`,
  };
}
