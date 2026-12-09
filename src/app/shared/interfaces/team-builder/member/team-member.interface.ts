import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { ItemSummary } from '@shared/interfaces/pokemon/item/item-summary.interface';
import { NatureRead } from '@shared/interfaces/pokemon/nature/nature-read.interface';
import { AbilityEmbed } from '@shared/interfaces/pokemon/ability/ability-embed.interface';
import { AbilitySummary } from '@shared/interfaces/pokemon/ability/ability-summary.interface';
import { SpeciesSummary } from '@shared/interfaces/pokemon/pokemon/species-summary.interface';

import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';

export interface TeamMember {
  readonly baseStats: StatSpread;
  readonly pokemonId: number;
  readonly name: string;
  /** The image fields are `null` for the few forms PokéAPI has no image for. */
  readonly spriteDefault: string | null;
  readonly spriteShiny: string | null;
  readonly artwork: string | null;
  readonly artworkShiny: string | null;
  readonly primaryType: TypeRead;
  readonly secondaryType: TypeRead | null;
  readonly species: SpeciesSummary;
  readonly availableAbilities: readonly AbilityEmbed[];
  level: number;
  shiny: boolean;
  nickname: string;
  evs: StatSpread;
  ivs: StatSpread;
  item: ItemSummary | null;
  nature: NatureRead | null;
  teraType: TypeRead | null;
  ability: AbilitySummary | null;
  moves: ReadonlyArray<MoveRead | null>;
}
