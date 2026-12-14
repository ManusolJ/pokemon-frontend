import { GameMoveChange } from './game-move-change.interface';

export type GameMoveChangeWrite = Omit<GameMoveChange, 'moveName'>;
