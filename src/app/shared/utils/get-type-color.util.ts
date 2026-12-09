import { PokemonType } from '@shared/enums/pokemon-types.enum';

import { TYPE_COLORS } from '@shared/constants/type-colors.constants';

const FALLBACK_COLOR = 'var(--color-muted)';

/** The colour of a Pokémon type by its API name (`fire`), or a neutral colour for anything else. */
export function getTypeColor(type: string | null | undefined): string {
  return type && type in TYPE_COLORS ? TYPE_COLORS[type as PokemonType] : FALLBACK_COLOR;
}
