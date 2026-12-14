import { GameFormatSummary } from '@shared/interfaces/pokemon/format/game-format-summary.interface';
import { TeamPokemonRead } from './team-pokemon-read.interface';
import { UserSummary } from '@shared/interfaces/pokemon/user/user-summary.interface';

export interface TeamRead {
  id: number;
  name: string;
  slug: string;
  isPublic: boolean;
  /** Markdown; null when the team has none. */
  strategy: string | null;
  /** `null` for a Free build. */
  format: GameFormatSummary | null;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  /** Optimistic-lock counter; send it back on PUT/PATCH so stale edits are refused. */
  version: number;
  owner: UserSummary;
  pokemon: TeamPokemonRead[];
  likedByCurrentUser: boolean;
}
