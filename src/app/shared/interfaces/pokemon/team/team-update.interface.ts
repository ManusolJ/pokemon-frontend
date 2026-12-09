import { TeamPokemonCreate } from './team-pokemon-create.interface';

export interface TeamUpdate {
  name: string;
  isPublic?: boolean;
  pokemon: TeamPokemonCreate[];
  /** The version last read; required, a stale one is refused with 409. */
  version: number;
}
