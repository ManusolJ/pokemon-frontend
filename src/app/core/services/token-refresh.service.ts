import { AuthService } from './auth.service';
import { TokenService } from './token.service';

import {
  map,
  tap,
  from,
  EMPTY,
  defer,
  concat,
  finalize,
  catchError,
  Observable,
  throwError,
  shareReplay,
  firstValueFrom,
  ignoreElements,
} from 'rxjs';

import { inject, Injectable } from '@angular/core';

/** Name of the Web Lock every tab of this origin takes before rotating the refresh token. */
export const REFRESH_LOCK_NAME = 'poketeam-token-refresh';

@Injectable({ providedIn: 'root' })
export class TokenRefreshService {
  private readonly authService = inject(AuthService);
  private readonly tokenService = inject(TokenService);

  private inFlight: Observable<string> | null = null;

  /**
   * Renews the access token. Callers in this tab share one request; callers in other tabs are
   * serialised behind a Web Lock, because the API treats a second use of a spent refresh token
   * as theft and revokes every session in its family.
   */
  refresh(): Observable<string> {
    if (!this.tokenService.hasRefreshToken()) {
      return throwError(() => new Error('No refresh token available'));
    }

    // Release on complete/error *before* shareReplay passes them on: a caller chained after
    // this request (renewAfterInFlight) must find the slot empty and start a new one. finalize
    // covers the remaining case, the source being torn down without settling.
    this.inFlight ??= this.renewAcrossTabs().pipe(
      tap({
        complete: () => this.release(),
        error: () => this.release(),
      }),
      finalize(() => this.release()),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    return this.inFlight;
  }

  renewAfterInFlight(): Observable<string> {
    const pending = this.inFlight;

    if (!pending) {
      return this.refresh();
    }

    return concat(
      pending.pipe(
        ignoreElements(),
        catchError(() => EMPTY),
      ),
      defer(() => this.refresh()),
    );
  }

  /**
   * Rotates under an origin-wide lock. The refresh token is read when the caller asks; if it is
   * different once the lock is ours, another tab rotated in the meantime and already stored a
   * new pair, so this tab adopts it rather than replaying the token that was just spent.
   */
  private renewAcrossTabs(): Observable<string> {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;

    if (!locks) {
      return this.rotate();
    }

    return defer(() => {
      const seen = this.tokenService.getRefreshToken();
      // The browser resolves the lock with the callback's settled value; the DOM typings
      // don't unwrap the promise, hence the cast.
      const granted = locks.request(REFRESH_LOCK_NAME, () =>
        this.renewHoldingLock(seen),
      ) as Promise<unknown> as Promise<string>;

      return from(granted);
    });
  }

  private async renewHoldingLock(seen: string | null): Promise<string> {
    const current = this.tokenService.getRefreshToken();

    if (current === null) {
      throw new Error('Signed out in another tab');
    }

    if (current !== seen) {
      const adopted = this.tokenService.reloadAccessToken();
      if (adopted !== null) {
        return adopted;
      }
    }

    return firstValueFrom(this.rotate());
  }

  private rotate(): Observable<string> {
    return this.authService.refreshAccessToken().pipe(map((response) => response.accessToken));
  }

  private release(): void {
    this.inFlight = null;
  }
}
