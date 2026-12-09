import type { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';

export interface PokemonSummary {
  id: number;
  name: string;
  order: number | null;
  spriteDefault: string | null;
  spriteShiny: string | null;
  primaryType: TypeRead;
  secondaryType: TypeRead | null;
}
