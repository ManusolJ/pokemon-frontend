import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { BattleStyle } from '@shared/interfaces/pokemon/format/battle-style.interface';

const GAME_LABELS: Record<Game, string> = { SV: 'Scarlet/Violet', CHAMPIONS: 'Champions' };
const STYLE_LABELS: Record<BattleStyle, string> = { SINGLES: 'Singles', DOUBLES: 'Doubles' };

export function gameLabel(game: Game): string {
  return GAME_LABELS[game];
}

export function battleStyleLabel(style: BattleStyle): string {
  return STYLE_LABELS[style];
}
