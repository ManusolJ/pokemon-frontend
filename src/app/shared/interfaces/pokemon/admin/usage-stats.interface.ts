/** Site usage from `GET /api/admin/stats`. Days are UTC dates (`YYYY-MM-DD`). */
export interface UsageStats {
  generatedAt: string;
  days: number;
  totals: { users: number; teams: number; publicTeams: number; likes: number };
  /** Signed-in users seen in the last 24 hours. */
  activeUsers1d: number;
  /** Signed-in users seen in the last 7 days. */
  activeUsers7d: number;
  /** Teams saved again after creation within the window. */
  teamsEdited: number;
  daily: readonly DailyCounts[];
  topPokemon: readonly PokemonUsage[];
  missedSearches: readonly MissedSearch[];
}

export interface DailyCounts {
  day: string;
  registrations: number;
  teamsCreated: number;
  likes: number;
}

export interface PokemonUsage {
  pokemonId: number;
  name: string;
  /** Teams that include this form. */
  teams: number;
}

export interface MissedSearch {
  resource: string;
  term: string;
  count: number;
  lastSeen: string;
}
