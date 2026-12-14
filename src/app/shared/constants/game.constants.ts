import { FilterOption } from '@shared/interfaces/ui/filter/filter-field.interface';

/** The games a Pokédex list can be narrowed to. */
export const GAME_FILTER_OPTIONS: readonly FilterOption[] = [
  { label: 'Champions', value: 'CHAMPIONS' },
  { label: 'Scarlet/Violet', value: 'SV' },
];

/** Champions caps every move at this many PP. */
export const CHAMPIONS_MAX_PP = 20;
