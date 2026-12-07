import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';

import { displayName } from '@shared/utils/display-name.util';

/*
 * Page titles and descriptions, as plain functions with no Angular dependency. The app sets them
 * in the browser and the edge worker (worker/) writes the same text into the HTML it serves, so
 * crawlers and link previews that don't run JavaScript see what visitors see.
 */

export const SITE_NAME = 'PokeTeam Builder';
export const SITE_ORIGIN = 'https://pokemon-team-builder.com';

export const DEFAULT_TITLE = `${SITE_NAME} - Competitive Team Builder & Pokédex`;
export const DEFAULT_DESCRIPTION =
  'Build competitive Pokémon teams with full EV and IV spreads, analyse type coverage and roles, and browse a complete Pokédex of 1,025 species and 919 moves.';

/** Path prefixes of the Pokédex detail pages; the last segment is the species or move slug. */
export const POKEMON_PAGE_PATH = '/pokedex/pokemon/';
export const MOVE_PAGE_PATH = '/pokedex/moves/';

const MAX_DESCRIPTION_LENGTH = 160;

/** The full `<title>`: the page's own title followed by the site name, or the site default. */
export function pageTitle(title: string | null): string {
  return title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE;
}

/** Whitespace collapsed and cut at a word boundary to fit a search-result snippet. */
export function pageDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_DESCRIPTION_LENGTH) {
    return clean;
  }
  const cut = clean.slice(0, MAX_DESCRIPTION_LENGTH - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:]$/, '')}…`;
}

export function pokemonTitle(pokemon: PokemonRead): string {
  return `${displayName(pokemon.name)}: base stats, abilities and moves`;
}

export function describePokemon(pokemon: PokemonRead): string {
  const types = [pokemon.primaryType, pokemon.secondaryType]
    .filter((type): type is TypeRead => type !== null)
    .map((type) => displayName(type.name))
    .join('/');
  const stats = [
    pokemon.baseHp,
    pokemon.baseAtk,
    pokemon.baseDef,
    pokemon.baseSpAtk,
    pokemon.baseSpDef,
    pokemon.baseSpeed,
  ];
  const total = stats.reduce((sum, stat) => sum + stat, 0);
  const abilities = [...pokemon.abilities]
    .sort((a, b) => a.slot - b.slot)
    .map(({ ability, isHidden }) => displayName(ability.name) + (isHidden ? ' (hidden)' : ''))
    .join(', ');

  return `${displayName(pokemon.name)}: ${types} type. Base stats ${stats.join('/')} (${total} total). Abilities: ${abilities}. Every move it learns, by level, TM and tutor.`;
}

export function moveTitle(move: MoveRead): string {
  return `${displayName(move.name)}: power, accuracy and effect`;
}

export function describeMove(move: MoveRead): string {
  const numbers = [
    move.power ? `power ${move.power}` : null,
    move.accuracy ? `accuracy ${move.accuracy}%` : null,
    `${move.pp} PP`,
  ]
    .filter((part) => part !== null)
    .join(', ');
  const effectText = move.shortEffect || move.flavorText || '';

  return `${displayName(move.name)}: ${displayName(move.type.name)}-type ${move.category.toLowerCase()} move. ${numbers.charAt(0).toUpperCase()}${numbers.slice(1)}. ${effectText}`;
}
