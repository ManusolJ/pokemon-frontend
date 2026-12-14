import { Game } from './game.interface';
import { BattleStyle } from './battle-style.interface';

export interface GameFormatWrite {
  name: string;
  game: Game;
  battleStyle: BattleStyle;
  showdownId: string | null;
  startsOn: string | null;
  endsOn: string | null;
}
