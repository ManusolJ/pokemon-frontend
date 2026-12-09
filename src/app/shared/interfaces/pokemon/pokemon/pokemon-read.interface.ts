import { SpeciesSummary } from './species-summary.interface';
import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { AbilityEmbed } from '@shared/interfaces/pokemon/ability/ability-embed.interface';

export interface PokemonRead {
  id: number;
  name: string;
  /** Pokédex position; `null` for forms that have none (megas, alternate forms). */
  order: number | null;
  species: SpeciesSummary;
  isDefaultForm: boolean;
  primaryType: TypeRead;
  secondaryType: TypeRead | null;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpAtk: number;
  baseSpDef: number;
  baseSpeed: number;
  heightInMeters: number;
  weightInKilograms: number;
  abilities: AbilityEmbed[];
  /** The image fields are `null` for the few forms PokéAPI has no image for. */
  artworkUrl: string | null;
  artworkShiny: string | null;
  spriteShiny: string | null;
  spriteDefault: string | null;
}
