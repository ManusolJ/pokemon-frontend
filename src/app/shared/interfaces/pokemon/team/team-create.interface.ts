import { TeamPokemonCreate } from './team-pokemon-create.interface';

export interface TeamCreate {
  name: string;
  isPublic: boolean;
  /** Markdown; an empty string clears it. */
  strategy: string;
  /** `null` for a Free build. */
  formatId: number | null;
  pokemon: TeamPokemonCreate[];
}
