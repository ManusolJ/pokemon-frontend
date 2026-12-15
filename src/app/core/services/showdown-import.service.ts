import { LEVEL_MAX } from '@shared/constants/stat.constants';
import {
  MAX_MOVES_PER_MEMBER,
  MAX_NICKNAME_LENGTH,
  MAX_TEAM_NAME_LENGTH,
} from '@shared/constants/teams.constants';

import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { GameFormat } from '@shared/interfaces/pokemon/format/game-format.interface';
import { NatureRead } from '@shared/interfaces/pokemon/nature/nature-read.interface';
import { ItemSummary } from '@shared/interfaces/pokemon/item/item-summary.interface';
import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { ShowdownSet } from '@shared/interfaces/team-builder/showdown/showdown-set.interface';
import { ShowdownPaste } from '@shared/interfaces/team-builder/showdown/showdown-paste.interface';
import { ShowdownImport } from '@shared/interfaces/team-builder/showdown/showdown-import.interface';

import { silentErrors } from '@core/http/http-context';

import { TEAM_SLOT_COUNT } from '@shared/utils/team.util';
import { pokeapiFormName, toSlug } from '@shared/utils/showdown.util';
import { newTeamMember } from '@shared/utils/team-member.util';
import { maxIvs } from '@shared/utils/stats.util';
import { evsToStatPoints, rulesFor } from '@shared/utils/game-rules.util';

import { ItemService } from './item.service';
import { MoveService } from './move.service';
import { TypeService } from './type.service';
import { NatureService } from './nature.service';
import { PokemonService } from './pokemon.service';

import { catchError, forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';

import { inject, Injectable } from '@angular/core';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

/** Room for every nature in one page. */
const NATURE_PAGE_SIZE = 50;

/** Thrown when nothing in the paste can be built; its message is meant for the user. */
export class ShowdownImportError extends Error {}

interface Catalog {
  readonly pokemon: ReadonlyArray<PokemonRead | null>;
  readonly moves: ReadonlyMap<string, MoveRead | null>;
  readonly items: ReadonlyMap<string, ItemSummary | null>;
  readonly natures: readonly NatureRead[];
  readonly types: readonly TypeRead[];
}

/**
 * Turns a parsed Showdown paste into a builder draft. Showdown names are matched to the
 * catalog's PokéAPI slugs; anything without a match is left out and reported as a warning.
 */
@Injectable({ providedIn: 'root' })
export class ShowdownImportService {
  private readonly itemService = inject(ItemService);
  private readonly moveService = inject(MoveService);
  private readonly typeService = inject(TypeService);
  private readonly natureService = inject(NatureService);
  private readonly pokemonService = inject(PokemonService);

  /**
   * Builds a draft from the paste, for `format`: the format its header names when this site has
   * it, otherwise the builder's current one. The sets are fitted to that format's game.
   */
  resolve(paste: ShowdownPaste, format: GameFormat | null = null): Observable<ShowdownImport> {
    const sets = paste.sets.slice(0, TEAM_SLOT_COUNT);
    if (sets.length === 0) {
      return throwError(() => new ShowdownImportError('No Pokémon found in the pasted text.'));
    }

    const moveSlugs = unique(sets.flatMap((set) => set.moves.map(toSlug)));
    const itemSlugs = unique(sets.flatMap((set) => (set.item ? [toSlug(set.item)] : [])));

    const catalog: Observable<Catalog> = forkJoin({
      pokemon: forkJoin(sets.map((set) => this.findPokemon(set.species))),
      moves: lookupAll(moveSlugs, (slug) => this.findMove(slug)),
      items: lookupAll(itemSlugs, (slug) => this.findItem(slug)),
      natures: this.natureService
        .getNaturePageWithFilter({}, { page: 0, size: NATURE_PAGE_SIZE })
        .pipe(map((page) => page.content)),
      types: this.typeService.getAllTypes(),
    });

    return catalog.pipe(
      map((found) => {
        const warnings: string[] = [];
        if (paste.sets.length > TEAM_SLOT_COUNT) {
          warnings.push(`Only the first ${TEAM_SLOT_COUNT} Pokémon were imported.`);
        }
        if (paste.formatShowdownId && paste.formatShowdownId !== format?.showdownId) {
          warnings.push(
            `The paste is for the Showdown format “${paste.formatShowdownId}”, which isn't one of this site's formats, so the team kept ${format ? format.name : 'Free build'}.`,
          );
        }

        const members: TeamMember[] = [];
        sets.forEach((set, index) => {
          const pokemon = found.pokemon[index];
          if (pokemon) {
            members.push(toMember(set, pokemon, found, warnings));
          } else {
            warnings.push(`Couldn't find the Pokémon “${set.species}”, so it was left out.`);
          }
        });

        if (members.length === 0) {
          throw new ShowdownImportError('None of the Pokémon in the paste could be found.');
        }
        const fitted = fitToGame(members, format?.game ?? null, warnings);

        const slots: Array<TeamMember | null> = Array.from({ length: TEAM_SLOT_COUNT }, () => null);
        fitted.forEach((member, index) => (slots[index] = member));

        return {
          draft: {
            name: (paste.teamName ?? '').slice(0, MAX_TEAM_NAME_LENGTH),
            isPrivate: true,
            strategy: '',
            formatId: format?.id ?? null,
            members: slots,
            sourceId: null,
            sourceVersion: null,
          },
          warnings,
        };
      }),
    );
  }

  /**
   * Tries the form the name maps to, then the species' default form: Showdown writes
   * `Landorus` where the catalog has `landorus-incarnate`.
   */
  private findPokemon(species: string): Observable<PokemonRead | null> {
    return this.pokemonService
      .getPokemonPageWithFilter({ nameExact: pokeapiFormName(species) }, { page: 0, size: 1 })
      .pipe(
        switchMap((page) =>
          page.content[0]
            ? of(page.content[0])
            : this.pokemonService
                .getDefaultFormBySpecies(toSlug(species), silentErrors())
                .pipe(catchError(notFoundAsNull)),
        ),
      );
  }

  private findMove(slug: string): Observable<MoveRead | null> {
    return this.moveService
      .getMovePageWithFilter({ nameExact: slug }, { page: 0, size: 1 })
      .pipe(map((page) => page.content[0] ?? null));
  }

  private findItem(slug: string): Observable<ItemSummary | null> {
    return this.itemService.getItemPageWithFilter({ nameExact: slug }, { page: 0, size: 1 }).pipe(
      map((page) => {
        const item = page.content[0];
        return item ? { id: item.id, name: item.name, spriteUrl: item.spriteUrl } : null;
      }),
    );
  }
}

function toMember(
  set: ShowdownSet,
  pokemon: PokemonRead,
  catalog: Catalog,
  warnings: string[],
): TeamMember {
  const label = set.nickname || set.species;
  const missing = (what: string, name: string) =>
    warnings.push(`${label}: couldn't find the ${what} “${name}”.`);

  const base = newTeamMember(pokemon);

  let ability = base.ability;
  if (set.ability) {
    const slug = toSlug(set.ability);
    ability = pokemon.abilities.find((entry) => entry.ability.name === slug)?.ability ?? null;
    if (!ability) {
      warnings.push(`${label}: “${set.ability}” isn't one of its abilities.`);
    }
  } else {
    ability = [...pokemon.abilities].sort((a, b) => a.slot - b.slot)[0]?.ability ?? null;
  }

  let item = base.item;
  if (set.item) {
    item = catalog.items.get(toSlug(set.item)) ?? null;
    if (!item) {
      missing('item', set.item);
    }
  }

  let nature = base.nature;
  if (set.nature) {
    const slug = toSlug(set.nature);
    nature = catalog.natures.find((entry) => entry.name === slug) ?? null;
    if (!nature) {
      missing('nature', set.nature);
    }
  }

  let teraType = base.teraType;
  if (set.teraType) {
    const slug = toSlug(set.teraType);
    teraType = catalog.types.find((type) => type.name === slug) ?? null;
    if (!teraType) {
      missing('Tera type', set.teraType);
    }
  }

  const moves: Array<MoveRead | null> = [];
  for (const name of set.moves) {
    const move = catalog.moves.get(toSlug(name)) ?? null;
    if (!move) {
      missing('move', name);
    } else if (!moves.some((known) => known?.id === move.id)) {
      moves.push(move);
    }
  }
  if (moves.length > MAX_MOVES_PER_MEMBER) {
    warnings.push(`${label}: only its first ${MAX_MOVES_PER_MEMBER} moves were kept.`);
  }

  return {
    ...base,
    nickname: (set.nickname ?? '').slice(0, MAX_NICKNAME_LENGTH),
    level: set.level ?? LEVEL_MAX,
    shiny: set.shiny,
    ability,
    item,
    nature,
    teraType,
    evs: { ...base.evs, ...set.evs },
    ivs: { ...base.ivs, ...set.ivs },
    moves: Array.from({ length: MAX_MOVES_PER_MEMBER }, (_, slot) => moves[slot] ?? null),
  };
}

function lookupAll<T>(
  slugs: readonly string[],
  find: (slug: string) => Observable<T | null>,
): Observable<ReadonlyMap<string, T | null>> {
  if (slugs.length === 0) {
    return of(new Map<string, T | null>());
  }
  return forkJoin(
    slugs.map((slug) => find(slug).pipe(map((found) => [slug, found] as const))),
  ).pipe(map((entries) => new Map(entries)));
}

function notFoundAsNull(error: unknown): Observable<null> {
  if (
    error instanceof HttpErrorResponse &&
    (error.status === HttpStatusCode.NotFound || error.status === HttpStatusCode.BadRequest)
  ) {
    return of(null);
  }
  return throwError(() => error);
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

/**
 * Fits imported sets to the format's game. For Champions: level 50, IVs of 31, no Tera, and
 * Stat Points.
 * Showdown writes Champions Stat Points on its `EVs:` line, so a spread that only fits as EVs
 * (more than 32 in a stat or 66 in all) is taken for Scarlet/Violet EVs and converted.
 */
function fitToGame(members: TeamMember[], game: Game | null, warnings: string[]): TeamMember[] {
  const rules = rulesFor(game);
  if (rules.game !== 'CHAMPIONS') {
    return members;
  }
  const { perStat, total } = rules.training;
  let convertedEvs = false;
  let droppedTera = false;

  const fitted = members.map((member) => {
    const values = Object.values(member.evs);
    const looksLikeEvs =
      values.some((value) => value > perStat) || values.reduce((a, b) => a + b, 0) > total;
    convertedEvs ||= looksLikeEvs;
    droppedTera ||= member.teraType !== null;
    return {
      ...member,
      evs: looksLikeEvs ? evsToStatPoints(member.evs) : member.evs,
      level: rules.fixedLevel ?? member.level,
      ivs: maxIvs(),
      teraType: null,
    };
  });

  if (convertedEvs) {
    warnings.push('EVs were converted to Stat Points (252 → 32, 4 → 1).');
  }
  if (droppedTera) {
    warnings.push('Tera types were left out: Champions has no Terastallization.');
  }
  return fitted;
}
