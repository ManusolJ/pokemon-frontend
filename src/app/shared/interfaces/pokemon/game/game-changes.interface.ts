import { GameMoveChange } from './game-move-change.interface';
import { GameAbilityChange } from './game-ability-change.interface';

export interface GameChanges {
  moves: GameMoveChange[];
  abilities: GameAbilityChange[];
}
