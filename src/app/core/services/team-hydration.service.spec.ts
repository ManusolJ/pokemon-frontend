import { Page } from '@shared/interfaces/api/page.interface';
import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { TeamRead } from '@shared/interfaces/pokemon/team/team-read.interface';
import { MoveFilter } from '@shared/interfaces/pokemon/move/move-filter.interface';
import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';
import { PokemonFilter } from '@shared/interfaces/pokemon/pokemon/pokemon-filter.interface';
import { TeamPokemonRead } from '@shared/interfaces/pokemon/team/team-pokemon-read.interface';

import { MoveService } from './move.service';
import { TeamService } from './team.service';
import { PokemonService } from './pokemon.service';
import { TeamHydrationService } from './team-hydration.service';

import { firstValueFrom, of } from 'rxjs';

import { TestBed } from '@angular/core/testing';

/**
 * Opening a team in the builder needs the full Pokémon and moves behind the team's embeds.
 * They come in one request per kind, not one per id.
 */
describe('TeamHydrationService', () => {
  let pokemonFilters: PokemonFilter[];
  let moveFilters: MoveFilter[];

  const pageOf = <T>(content: T[]) => ({ content }) as unknown as Page<T>;
  const pokemon = (id: number) => ({ id, name: `p${id}`, abilities: [] }) as unknown as PokemonRead;
  const move = (id: number) => ({ id, name: `m${id}` }) as unknown as MoveRead;

  const member = (pokemonId: number, moves: Array<[slot: number, moveId: number]>) =>
    ({
      pokemon: { id: pokemonId },
      moves: moves.map(([slotPosition, id]) => ({ slotPosition, move: { id } })),
    }) as unknown as TeamPokemonRead;

  const team = (members: TeamPokemonRead[]) =>
    ({ id: 1, name: 'Kanto', isPublic: true, version: 2, pokemon: members }) as unknown as TeamRead;

  beforeEach(() => {
    pokemonFilters = [];
    moveFilters = [];

    TestBed.configureTestingModule({
      providers: [
        TeamHydrationService,
        { provide: TeamService, useValue: {} },
        {
          provide: PokemonService,
          useValue: {
            getPokemonPageWithFilter: (filter: PokemonFilter) => {
              pokemonFilters.push(filter);
              return of(pageOf((filter.ids ?? []).map(pokemon)));
            },
          },
        },
        {
          provide: MoveService,
          useValue: {
            getMovePageWithFilter: (filter: MoveFilter) => {
              moveFilters.push(filter);
              return of(pageOf((filter.ids ?? []).map(move)));
            },
          },
        },
      ],
    });
  });

  const hydrate = (value: TeamRead) =>
    firstValueFrom(TestBed.inject(TeamHydrationService).hydrate(value));

  it('fetches each kind once, without repeating shared ids', async () => {
    const draft = await hydrate(
      team([
        member(25, [
          [1, 85],
          [2, 98],
        ]),
        member(25, [[1, 85]]),
        member(6, [[4, 53]]),
      ]),
    );

    expect(pokemonFilters).toEqual([{ ids: [25, 6] }]);
    expect(moveFilters).toEqual([{ ids: [85, 98, 53] }]);
    expect(draft.members.filter((m) => m !== null)).toHaveLength(3);
  });

  it('puts each move back in its slot', async () => {
    const draft = await hydrate(
      team([
        member(25, [
          [3, 85],
          [1, 98],
        ]),
      ]),
    );

    expect(draft.members[0]?.moves.map((m) => m?.id ?? null)).toEqual([98, null, 85, null]);
  });

  it('opens an empty team without any request', async () => {
    const draft = await hydrate(team([]));

    expect(pokemonFilters).toEqual([]);
    expect(moveFilters).toEqual([]);
    expect(draft.members.every((m) => m === null)).toBe(true);
  });

  it('skips the move request when no member has moves', async () => {
    await hydrate(team([member(25, [])]));

    expect(pokemonFilters).toHaveLength(1);
    expect(moveFilters).toEqual([]);
  });
});
