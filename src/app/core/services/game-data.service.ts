import { ADMIN_ENDPOINT } from '@shared/constants/api.constants';

import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { GameChanges } from '@shared/interfaces/pokemon/game/game-changes.interface';
import { GameLearnset } from '@shared/interfaces/pokemon/game/game-learnset.interface';
import { GameDataSummary } from '@shared/interfaces/pokemon/game/game-data-summary.interface';
import { GameMoveChangeWrite } from '@shared/interfaces/pokemon/game/game-move-change-write.interface';

import { BaseApiService } from './base-api.service';

import { Observable, shareReplay } from 'rxjs';

import { Injectable } from '@angular/core';

const ENDPOINT = 'games';

/** Data that differs between games: rebalanced moves and abilities, and learnsets. */
@Injectable({ providedIn: 'root' })
export class GameDataService extends BaseApiService {
  private readonly changes = new Map<Game, Observable<GameChanges>>();

  /** Every move and ability the game changes. Loaded once per game and kept. */
  getChanges(game: Game): Observable<GameChanges> {
    let changes = this.changes.get(game);
    if (!changes) {
      changes = this.get<GameChanges>(`${ENDPOINT}/${game}/changes`).pipe(
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.changes.set(game, changes);
    }
    return changes;
  }

  getLearnset(game: Game, pokemonId: number): Observable<GameLearnset> {
    return this.get<GameLearnset>(`${ENDPOINT}/${game}/learnsets/${pokemonId}`);
  }

  getSummary(game: Game): Observable<GameDataSummary> {
    return this.get<GameDataSummary>(`${ADMIN_ENDPOINT}${ENDPOINT}/${game}/summary`);
  }

  saveMoveChange(game: Game, moveName: string, change: GameMoveChangeWrite): Observable<void> {
    this.changes.delete(game);
    return this.put<void>(`${ADMIN_ENDPOINT}${ENDPOINT}/${game}/move-changes/${moveName}`, change);
  }

  deleteMoveChange(game: Game, moveName: string): Observable<void> {
    this.changes.delete(game);
    return this.delete<void>(`${ADMIN_ENDPOINT}${ENDPOINT}/${game}/move-changes/${moveName}`);
  }

  saveAbilityChange(game: Game, abilityName: string, shortEffect: string): Observable<void> {
    this.changes.delete(game);
    return this.put<void>(`${ADMIN_ENDPOINT}${ENDPOINT}/${game}/ability-changes/${abilityName}`, {
      shortEffect,
    });
  }

  deleteAbilityChange(game: Game, abilityName: string): Observable<void> {
    this.changes.delete(game);
    return this.delete<void>(`${ADMIN_ENDPOINT}${ENDPOINT}/${game}/ability-changes/${abilityName}`);
  }
}
