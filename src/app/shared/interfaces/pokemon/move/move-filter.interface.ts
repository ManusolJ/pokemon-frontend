export interface MoveFilter {
  id?: number;
  /** Batch lookup by id; at most 100 per request. */
  ids?: readonly number[];
  pokemonId?: number;
  name?: string;
  nameExact?: string;
  typeId?: number;
  category?: string;
  priority?: number;
  minPower?: number;
  maxPower?: number;
  minAccuracy?: number;
  maxAccuracy?: number;
}
