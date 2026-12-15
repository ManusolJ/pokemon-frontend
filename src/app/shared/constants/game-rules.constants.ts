import { Game } from '@shared/interfaces/pokemon/format/game.interface';

/** How a game lets players train stats: EVs in Scarlet/Violet, Stat Points in Champions. */
export interface TrainingRules {
  /** Plural, as shown to users: "EVs", "Stat Points". */
  readonly label: string;
  readonly singularLabel: string;
  readonly perStat: number;
  readonly total: number;
  readonly step: number;
}

/** A game's battle mechanics, as far as building a team goes. */
export interface GameRules {
  readonly game: Game;
  readonly training: TrainingRules;
  /** The level every Pokémon battles at, or `null` when the player chooses it. */
  readonly fixedLevel: number | null;
  /** The IV every stat has, or `null` when the player chooses them. */
  readonly fixedIv: number | null;
  readonly tera: boolean;
}

export const GAME_RULES: Readonly<Record<Game, GameRules>> = {
  SV: {
    game: 'SV',
    training: { label: 'EVs', singularLabel: 'EV', perStat: 252, total: 510, step: 4 },
    fixedLevel: null,
    fixedIv: null,
    tera: true,
  },
  CHAMPIONS: {
    game: 'CHAMPIONS',
    training: {
      label: 'Stat Points',
      singularLabel: 'Stat Point',
      perStat: 32,
      total: 66,
      step: 1,
    },
    fixedLevel: 50,
    fixedIv: 31,
    tera: false,
  },
};
