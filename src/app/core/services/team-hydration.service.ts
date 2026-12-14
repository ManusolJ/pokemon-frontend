import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { TeamRead } from '@shared/interfaces/pokemon/team/team-read.interface';
import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';
import { TeamDraft } from '@shared/interfaces/team-builder/member/team-draft.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { TeamPokemonRead } from '@shared/interfaces/pokemon/team/team-pokemon-read.interface';
import { TeamPokemonMoveEmbed } from '@shared/interfaces/pokemon/team/team-pokemon-move.interface';

import { MoveService } from './move.service';
import { TeamService } from './team.service';
import { PokemonService } from './pokemon.service';

import { forkJoin, map, Observable, of, switchMap } from 'rxjs';

import { inject, Injectable } from '@angular/core';

import { TEAM_SLOT_COUNT } from '@shared/utils/team.util';
import { MAX_MOVES_PER_MEMBER } from '@shared/constants/teams.constants';

@Injectable({ providedIn: 'root' })
export class TeamHydrationService {
  private readonly moveService = inject(MoveService);
  private readonly teamService = inject(TeamService);
  private readonly pokemonService = inject(PokemonService);

  /**
   * Builds a builder draft from a saved team. The team only embeds names and ids, so the full
   * Pokémon (stats, abilities) and moves are fetched in one batch request each, not one per id.
   */
  hydrate(team: TeamRead, { asDraft = false } = {}): Observable<TeamDraft> {
    if (team.pokemon.length === 0) {
      return of(this.toDraft(team, [], asDraft));
    }

    const pokemonIds = unique(team.pokemon.map((member) => member.pokemon.id));
    const moveIds = unique(team.pokemon.flatMap((member) => member.moves.map((m) => m.move.id)));

    return forkJoin({
      pokemon: this.fetchPokemon(pokemonIds),
      moves: this.fetchMoves(moveIds),
    }).pipe(
      map(({ pokemon, moves }) => {
        const members = team.pokemon.map((member) => {
          const read = pokemon.get(member.pokemon.id);
          if (!read) {
            throw new Error(`Pokémon ${member.pokemon.id} is no longer in the catalog.`);
          }
          return this.toMember(read, member, moves);
        });
        return this.toDraft(team, members, asDraft);
      }),
    );
  }

  loadSelfTeamAsDraft(id: number): Observable<TeamDraft> {
    return this.teamService
      .getOneSelfTeam({ id })
      .pipe(switchMap((team) => this.hydrate(team, { asDraft: false })));
  }

  loadPublicTeamAsDraft(id: number): Observable<TeamDraft> {
    return this.teamService
      .getOnePublicTeam({ id })
      .pipe(switchMap((team) => this.hydrate(team, { asDraft: true })));
  }

  private fetchPokemon(ids: readonly number[]): Observable<ReadonlyMap<number, PokemonRead>> {
    return this.pokemonService
      .getPokemonPageWithFilter({ ids }, { page: 0, size: ids.length })
      .pipe(map((page) => byId(page.content)));
  }

  private fetchMoves(ids: readonly number[]): Observable<ReadonlyMap<number, MoveRead>> {
    if (ids.length === 0) {
      return of(new Map<number, MoveRead>());
    }
    return this.moveService
      .getMovePageWithFilter({ ids }, { page: 0, size: ids.length })
      .pipe(map((page) => byId(page.content)));
  }

  private toMember(
    pokemon: PokemonRead,
    source: TeamPokemonRead,
    moves: ReadonlyMap<number, MoveRead>,
  ): TeamMember {
    return {
      baseStats: {
        hp: pokemon.baseHp,
        attack: pokemon.baseAtk,
        defense: pokemon.baseDef,
        specialAttack: pokemon.baseSpAtk,
        specialDefense: pokemon.baseSpDef,
        speed: pokemon.baseSpeed,
      },
      pokemonId: pokemon.id,
      name: pokemon.name,
      spriteDefault: pokemon.spriteDefault,
      spriteShiny: pokemon.spriteShiny,
      artwork: pokemon.artworkUrl,
      artworkShiny: pokemon.artworkShiny,
      primaryType: pokemon.primaryType,
      secondaryType: pokemon.secondaryType,
      species: pokemon.species,
      availableAbilities: pokemon.abilities,
      nickname: source.nickname ?? '',
      level: source.level,
      shiny: source.shiny,
      ability: source.ability,
      nature: source.nature,
      item: source.heldItem,
      teraType: source.teraType,
      evs: {
        hp: source.evHp,
        attack: source.evAtk,
        defense: source.evDef,
        specialAttack: source.evSpAtk,
        specialDefense: source.evSpDef,
        speed: source.evSpeed,
      },
      ivs: {
        hp: source.ivHp,
        attack: source.ivAtk,
        defense: source.ivDef,
        specialAttack: source.ivSpAtk,
        specialDefense: source.ivSpDef,
        speed: source.ivSpeed,
      },
      moves: this.toMoveSlots(source.moves, moves),
    };
  }

  private toMoveSlots(
    sources: readonly TeamPokemonMoveEmbed[],
    moves: ReadonlyMap<number, MoveRead>,
  ): ReadonlyArray<MoveRead | null> {
    const slots: Array<MoveRead | null> = Array.from({ length: MAX_MOVES_PER_MEMBER }, () => null);
    sources.forEach((slot) => {
      const position = slot.slotPosition - 1;
      if (position < 0 || position >= MAX_MOVES_PER_MEMBER) {
        return;
      }
      slots[position] = moves.get(slot.move.id) ?? null;
    });
    return slots;
  }

  private toDraft(team: TeamRead, members: readonly TeamMember[], asDraft: boolean): TeamDraft {
    return {
      name: team.name,
      isPrivate: asDraft ? true : !team.isPublic,
      strategy: team.strategy ?? '',
      formatId: team.format?.id ?? null,
      members: this.padToRoster(members),
      sourceId: asDraft ? null : team.id,
      sourceVersion: asDraft ? null : team.version,
    };
  }

  private padToRoster(members: readonly TeamMember[]): ReadonlyArray<TeamMember | null> {
    const slots: Array<TeamMember | null> = Array.from({ length: TEAM_SLOT_COUNT }, () => null);
    members.forEach((member, index) => {
      if (index < TEAM_SLOT_COUNT) {
        slots[index] = member;
      }
    });
    return slots;
  }
}

function unique(ids: readonly number[]): number[] {
  return [...new Set(ids)];
}

function byId<T extends { id: number }>(items: readonly T[]): ReadonlyMap<number, T> {
  return new Map(items.map((item) => [item.id, item]));
}
