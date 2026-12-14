import { Game } from '@shared/interfaces/pokemon/format/game.interface';

import { MoveCategoryKey } from '@shared/interfaces/ui/move-detail/move-category-key.interface';

export interface MoveFilter {
  id?: number;
  /** Batch lookup by id; at most 100 per request. */
  ids?: readonly number[];
  pokemonId?: number;
  name?: string;
  nameExact?: string;
  typeId?: number;
  category?: MoveCategoryKey;
  priority?: number;
  minPower?: number;
  maxPower?: number;
  minAccuracy?: number;
  maxAccuracy?: number;
  /** Only entries available in this game. */
  game?: Game;
}
