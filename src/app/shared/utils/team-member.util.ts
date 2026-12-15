import { LEVEL_MAX } from '@shared/constants/stat.constants';
import { MAX_MOVES_PER_MEMBER } from '@shared/constants/teams.constants';

import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

import { emptyEvs, maxIvs } from './stats.util';

/** A roster slot for this Pokémon with nothing chosen yet. */
export function newTeamMember(pokemon: PokemonRead, level: number = LEVEL_MAX): TeamMember {
  return {
    baseStats: {
      hp: pokemon.baseHp,
      attack: pokemon.baseAtk,
      defense: pokemon.baseDef,
      specialAttack: pokemon.baseSpAtk,
      specialDefense: pokemon.baseSpDef,
      speed: pokemon.baseSpeed,
    },
    pokemonId: pokemon.id,
    name: pokemon.name,
    spriteDefault: pokemon.spriteDefault,
    spriteShiny: pokemon.spriteShiny,
    artwork: pokemon.artworkUrl,
    artworkShiny: pokemon.artworkShiny,
    primaryType: pokemon.primaryType,
    secondaryType: pokemon.secondaryType,
    species: pokemon.species,
    availableAbilities: pokemon.abilities,
    nickname: '',
    level,
    shiny: false,
    ability: null,
    nature: null,
    item: null,
    teraType: null,
    evs: emptyEvs(),
    ivs: maxIvs(),
    moves: Array.from({ length: MAX_MOVES_PER_MEMBER }, () => null),
  };
}
