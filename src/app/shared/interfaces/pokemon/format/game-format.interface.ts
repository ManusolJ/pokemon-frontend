import { Game } from './game.interface';
import { BattleStyle } from './battle-style.interface';
import { FormatStatus } from './format-status.interface';

export interface GameFormat {
  id: number;
  name: string;
  game: Game;
  battleStyle: BattleStyle;
  /** Showdown's id for the format, such as `gen9championsvgc2026regmd`. */
  showdownId: string | null;
  /** ISO dates (`2026-12-02`); `null` means open-ended. */
  startsOn: string | null;
  endsOn: string | null;
  status: FormatStatus;
  version: number;
}
