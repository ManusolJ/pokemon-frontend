import { MoveCategory } from './move-category.interface';
import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';

export interface MoveRead {
  id: number;
  name: string;
  type: TypeRead;
  pp: number;
  /** `null` for moves without a damage roll (status moves, fixed-damage moves). */
  power: number | null;
  /** `null` for moves that can't miss. */
  accuracy: number | null;
  priority: number;
  category: MoveCategory;
  effect: string | null;
  flavorText: string | null;
  shortEffect: string | null;
  /** `null` for moves without a secondary effect. */
  effectChance: number | null;
}
