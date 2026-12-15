import { ADMIN_ENDPOINT } from '@shared/constants/api.constants';

import { GameFormat } from '@shared/interfaces/pokemon/format/game-format.interface';
import { GameFormatWrite } from '@shared/interfaces/pokemon/format/game-format-write.interface';

import { BaseApiService } from './base-api.service';

import { Observable, shareReplay, tap } from 'rxjs';

import { Injectable, signal } from '@angular/core';
import { HttpParams } from '@angular/common/http';

const ENDPOINT = 'formats';

/**
 * Formats teams can be built for. The full list is small, so it is loaded once and kept, both as
 * the observable callers subscribe to and as {@link formats}, which every reader shares. An admin
 * edit drops the kept list, and the next load refreshes both.
 */
@Injectable({ providedIn: 'root' })
export class FormatService extends BaseApiService {
  private all$: Observable<GameFormat[]> | null = null;
  private readonly _formats = signal<readonly GameFormat[] | null>(null);

  /** The last list loaded, or `null` until one has been. */
  readonly formats = this._formats.asReadonly();

  /** Every format, outdated ones included, newest first within current, upcoming, outdated. */
  getAllFormats(): Observable<GameFormat[]> {
    this.all$ ??= this.get<GameFormat[]>(
      ENDPOINT,
      new HttpParams().set('includeOutdated', true),
    ).pipe(
      tap((formats) => this._formats.set(formats)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.all$;
  }

  createFormat(format: GameFormatWrite): Observable<GameFormat> {
    return this.afterWrite(this.post<GameFormat>(`${ADMIN_ENDPOINT}${ENDPOINT}`, format));
  }

  updateFormat(id: number, format: GameFormatWrite): Observable<GameFormat> {
    return this.afterWrite(this.put<GameFormat>(`${ADMIN_ENDPOINT}${ENDPOINT}/${id}`, format));
  }

  copyFormat(id: number): Observable<GameFormat> {
    return this.afterWrite(this.post<GameFormat>(`${ADMIN_ENDPOINT}${ENDPOINT}/${id}/copy`, {}));
  }

  private afterWrite<T>(request: Observable<T>): Observable<T> {
    this.all$ = null;
    return request;
  }
}
