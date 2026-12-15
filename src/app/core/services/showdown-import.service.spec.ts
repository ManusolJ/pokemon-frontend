import { Page } from '@shared/interfaces/api/page.interface';
import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { ItemRead } from '@shared/interfaces/pokemon/item/item-read.interface';
import { MoveFilter } from '@shared/interfaces/pokemon/move/move-filter.interface';
import { ItemFilter } from '@shared/interfaces/pokemon/item/item-filter.interface';
import { NatureRead } from '@shared/interfaces/pokemon/nature/nature-read.interface';
import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';
import { PokemonFilter } from '@shared/interfaces/pokemon/pokemon/pokemon-filter.interface';

import { parseShowdownPaste } from '@shared/utils/showdown.util';

import { ItemService } from './item.service';
import { MoveService } from './move.service';
import { TypeService } from './type.service';
import { NatureService } from './nature.service';
import { PokemonService } from './pokemon.service';
import { ShowdownImportError, ShowdownImportService } from './showdown-import.service';

import { firstValueFrom, of, throwError } from 'rxjs';

import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';

/** A paste names things the way Showdown does; the import finds them in the catalog by slug. */
describe('ShowdownImportService', () => {
  let speciesLookups: string[];
  let moveLookups: string[];

  const pageOf = <T>(content: T[]) => ({ content }) as unknown as Page<T>;

  const catalogPokemon: Record<string, PokemonRead> = {
    'landorus-incarnate': pokemon(645, 'landorus-incarnate', ['sheer-force', 'intimidate']),
    'iron-hands': pokemon(992, 'iron-hands', ['quark-drive']),
    'gimmighoul-chest': pokemon(999, 'gimmighoul-chest', ['rattled']),
  };
  const catalogMoves: Record<string, MoveRead> = {
    'earth-power': { id: 414, name: 'earth-power' } as MoveRead,
    protect: { id: 182, name: 'protect' } as MoveRead,
    'fake-out': { id: 252, name: 'fake-out' } as MoveRead,
  };
  const catalogItems: Record<string, ItemRead> = {
    'life-orb': { id: 247, name: 'life-orb', spriteUrl: 'orb.png' } as ItemRead,
  };
  const natures = [{ id: 15, name: 'modest' } as NatureRead];
  const types = [
    { id: 13, name: 'electric' },
    { id: 10, name: 'fire' },
  ];

  function pokemon(id: number, name: string, abilities: string[]): PokemonRead {
    return {
      id,
      name,
      species: { name: name.split('-')[0] },
      abilities: abilities.map((ability, index) => ({
        slot: index + 1,
        isHidden: false,
        ability: { id: id * 10 + index, name: ability },
      })),
    } as unknown as PokemonRead;
  }

  beforeEach(() => {
    speciesLookups = [];
    moveLookups = [];

    TestBed.configureTestingModule({
      providers: [
        ShowdownImportService,
        {
          provide: PokemonService,
          useValue: {
            getPokemonPageWithFilter: (filter: PokemonFilter) => {
              const found = catalogPokemon[filter.nameExact ?? ''];
              return of(pageOf(found ? [found] : []));
            },
            getDefaultFormBySpecies: (species: string) => {
              speciesLookups.push(species);
              return species === 'gimmighoul'
                ? of(catalogPokemon['gimmighoul-chest'])
                : throwError(() => new HttpErrorResponse({ status: 404 }));
            },
          },
        },
        {
          provide: MoveService,
          useValue: {
            getMovePageWithFilter: (filter: MoveFilter) => {
              moveLookups.push(filter.nameExact ?? '');
              const found = catalogMoves[filter.nameExact ?? ''];
              return of(pageOf(found ? [found] : []));
            },
          },
        },
        {
          provide: ItemService,
          useValue: {
            getItemPageWithFilter: (filter: ItemFilter) => {
              const found = catalogItems[filter.nameExact ?? ''];
              return of(pageOf(found ? [found] : []));
            },
          },
        },
        {
          provide: NatureService,
          useValue: { getNaturePageWithFilter: () => of(pageOf(natures)) },
        },
        { provide: TypeService, useValue: { getAllTypes: () => of(types) } },
      ],
    });
  });

  const importPaste = (text: string) =>
    firstValueFrom(TestBed.inject(ShowdownImportService).resolve(parseShowdownPaste(text)));

  it('builds a draft from a paste', async () => {
    const { draft, warnings } = await importPaste(`=== [gen9vgc] Rain ===

Lando (Landorus) @ Life Orb
Ability: Sheer Force
Level: 50
Tera Type: Electric
EVs: 252 SpA / 252 Spe
Modest Nature
IVs: 0 Atk
- Earth Power
- Protect
`);

    expect(warnings).toEqual([
      "The paste is for the Showdown format “gen9vgc”, which isn't one of this site's formats, so the team kept Free build.",
    ]);
    expect(draft.name).toBe('Rain');
    expect(draft.formatId).toBeNull();
    expect(draft.isPrivate).toBe(true);
    expect(draft.sourceId).toBeNull();

    const lando = draft.members[0]!;
    expect(lando.name).toBe('landorus-incarnate');
    expect(lando.nickname).toBe('Lando');
    expect(lando.level).toBe(50);
    expect(lando.ability?.name).toBe('sheer-force');
    expect(lando.item).toEqual({ id: 247, name: 'life-orb', spriteUrl: 'orb.png' });
    expect(lando.nature?.name).toBe('modest');
    expect(lando.teraType?.name).toBe('electric');
    expect(lando.evs).toEqual({
      hp: 0,
      attack: 0,
      defense: 0,
      specialAttack: 252,
      specialDefense: 0,
      speed: 252,
    });
    expect(lando.ivs.attack).toBe(0);
    expect(lando.ivs.speed).toBe(31);
    expect(lando.moves.map((move) => move?.name ?? null)).toEqual([
      'earth-power',
      'protect',
      null,
      null,
    ]);
    expect(draft.members.slice(1)).toEqual([null, null, null, null, null]);
  });

  it('fits the sets to a Champions format: Stat Points, level 50, no Tera', async () => {
    const regMd = {
      id: 7,
      name: 'Reg M-D Doubles',
      game: 'CHAMPIONS',
      battleStyle: 'DOUBLES',
      showdownId: 'gen9championsvgc2026regmd',
      startsOn: null,
      endsOn: null,
      status: 'CURRENT',
      version: 0,
    } as const;
    const paste = parseShowdownPaste(`=== [gen9championsvgc2026regmd] Rain ===

Landorus @ Life Orb
Ability: Sheer Force
Tera Type: Electric
EVs: 4 HP / 252 SpA / 252 Spe
IVs: 0 Atk
- Earth Power`);

    const { draft, warnings } = await firstValueFrom(
      TestBed.inject(ShowdownImportService).resolve(paste, regMd),
    );

    const lando = draft.members[0]!;
    expect(draft.formatId).toBe(7);
    expect(lando.level).toBe(50);
    expect(lando.ivs.attack).toBe(31);
    expect(lando.teraType).toBeNull();
    expect(lando.evs).toEqual({
      hp: 1,
      attack: 0,
      defense: 0,
      specialAttack: 32,
      specialDefense: 0,
      speed: 32,
    });
    expect(warnings).toEqual([
      'EVs were converted to Stat Points (252 → 32, 4 → 1).',
      'Tera types were left out: Champions has no Terastallization.',
    ]);
  });

  it('keeps a Champions spread that already fits as Stat Points', async () => {
    const regMd = { id: 7, name: 'Reg M-D', game: 'CHAMPIONS', showdownId: 'x' } as never;
    const paste = parseShowdownPaste(
      'Landorus\nAbility: Sheer Force\nEVs: 32 SpA / 32 Spe / 2 HP\n- Earth Power',
    );

    const { draft, warnings } = await firstValueFrom(
      TestBed.inject(ShowdownImportService).resolve(paste, regMd),
    );

    expect(draft.members[0]!.evs.specialAttack).toBe(32);
    expect(warnings).toEqual([]);
  });

  it('falls back to the species’ default form', async () => {
    const { draft } = await importPaste('Gimmighoul\n- Protect');

    expect(speciesLookups).toEqual(['gimmighoul']);
    expect(draft.members[0]?.name).toBe('gimmighoul-chest');
  });

  it('finds forms Showdown names differently without the fallback', async () => {
    const { draft } = await importPaste('Landorus\n- Protect');

    expect(speciesLookups).toEqual([]);
    expect(draft.members[0]?.name).toBe('landorus-incarnate');
  });

  it('looks each move up once, however many Pokémon share it', async () => {
    await importPaste('Iron Hands\n- Fake Out\n- Protect\n\nLandorus-Incarnate\n- Protect\n');

    expect(moveLookups.sort()).toEqual(['fake-out', 'protect']);
  });

  it('leaves out what the catalog lacks and says so', async () => {
    const { draft, warnings } = await importPaste(`Iron Hands @ Mystery Orb
Ability: Levitate
Tera Type: Fire
Jolly Nature
- Fake Out
- Splash Dance

Missingno
- Protect
`);

    const hands = draft.members[0]!;
    expect(hands.item).toBeNull();
    expect(hands.ability).toBeNull();
    expect(hands.nature).toBeNull();
    expect(hands.teraType?.name).toBe('fire');
    expect(hands.moves[0]?.name).toBe('fake-out');
    expect(hands.moves[1]).toBeNull();
    expect(draft.members[1]).toBeNull();
    expect(warnings).toEqual([
      "Iron Hands: “Levitate” isn't one of its abilities.",
      "Iron Hands: couldn't find the item “Mystery Orb”.",
      "Iron Hands: couldn't find the nature “Jolly”.",
      "Iron Hands: couldn't find the move “Splash Dance”.",
      "Couldn't find the Pokémon “Missingno”, so it was left out.",
    ]);
  });

  it('gives a Pokémon its first ability when the paste names none', async () => {
    const { draft } = await importPaste('Landorus-Incarnate\n- Protect');

    expect(draft.members[0]?.ability?.name).toBe('sheer-force');
  });

  it('keeps six Pokémon at most', async () => {
    const paste = Array.from({ length: 7 }, () => 'Iron Hands').join('\n\n');
    const { draft, warnings } = await importPaste(paste);

    expect(draft.members.every((member) => member !== null)).toBe(true);
    expect(warnings).toEqual(['Only the first 6 Pokémon were imported.']);
  });

  it('fails when no Pokémon can be found', async () => {
    await expect(importPaste('Missingno')).rejects.toBeInstanceOf(ShowdownImportError);
    await expect(importPaste('')).rejects.toBeInstanceOf(ShowdownImportError);
  });
});
