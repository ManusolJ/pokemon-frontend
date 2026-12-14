import { Game } from '@shared/interfaces/pokemon/format/game.interface';

export interface PokemonFilter {
  id?: number;
  /** Batch lookup by id; at most 100 per request. */
  ids?: readonly number[];
  name?: string;
  nameExact?: string;
  primaryTypeId?: number;
  secondaryTypeId?: number;
  typeIds?: readonly number[];
  minHeight?: number;
  maxHeight?: number;
  minWeight?: number;
  maxWeight?: number;
  minBaseHp?: number;
  maxBaseHp?: number;
  minBaseAtk?: number;
  maxBaseAtk?: number;
  minBaseDef?: number;
  maxBaseDef?: number;
  minBaseSpAtk?: number;
  maxBaseSpAtk?: number;
  minBaseSpDef?: number;
  maxBaseSpDef?: number;
  minBaseSpeed?: number;
  maxBaseSpeed?: number;
  isDefaultForm?: boolean;
  generation?: number;
  nationalDexNumber?: number;
  isBaby?: boolean;
  isMythical?: boolean;
  isLegendary?: boolean;
  isGenderless?: boolean;
  minGenderRate?: number;
  maxGenderRate?: number;
  minBaseHappiness?: number;
  maxBaseHappiness?: number;
  growthRate?: string;
  eggGroups?: string[];
  hasPreviousEvolution?: boolean;
  evolutionItem?: string;
  evolvesWithItem?: boolean;
  evolutionTrigger?: string;
  minEvolutionLevel?: number;
  maxEvolutionLevel?: number;
  evolutionTimeOfDay?: string;
  evolvesWithLevelUp?: boolean;
  evolvesWithHappiness?: boolean;
  /** Only entries available in this game. */
  game?: Game;
}
