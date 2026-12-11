import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';

/** One Pokémon of a Showdown paste, with every name exactly as the paste wrote it. */
export interface ShowdownSet {
  readonly species: string;
  readonly nickname: string | null;
  readonly item: string | null;
  readonly ability: string | null;
  readonly level: number | null;
  readonly shiny: boolean;
  readonly teraType: string | null;
  readonly nature: string | null;
  readonly evs: Partial<StatSpread>;
  readonly ivs: Partial<StatSpread>;
  readonly moves: readonly string[];
}
