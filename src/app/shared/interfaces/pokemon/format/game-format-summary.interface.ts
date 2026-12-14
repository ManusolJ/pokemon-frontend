import { Game } from './game.interface';
import { BattleStyle } from './battle-style.interface';
import { FormatStatus } from './format-status.interface';

/** The part of a format a team carries: enough for its label and the Outdated mark. */
export interface GameFormatSummary {
  id: number;
  name: string;
  game: Game;
  battleStyle: BattleStyle;
  status: FormatStatus;
}
