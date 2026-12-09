import { TokenService } from '@core/services/token.service';
import { TokenRefreshService } from '@core/services/token-refresh.service';

import { authGuard } from './auth.guard';

import { defer, firstValueFrom, isObservable, Observable, of, throwError } from 'rxjs';

import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  GuardResult,
  MaybeAsync,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

/**
 * A page that needs a signed-in user is only opened with a session that is valid now or was just
 * renewed. Anyone else goes to sign in, and is brought back to the page they asked for afterwards.
 */
describe('authGuard', () => {
  let authenticated: boolean;
  let expiringSoon: boolean;
  let refreshCalls: number;
  let renewal: Observable<string>;

  beforeEach(() => {
    authenticated = true;
    expiringSoon = false;
    refreshCalls = 0;
    renewal = of('fresh-access');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: TokenService,
          useValue: {
            isAuthenticated: () => authenticated,
            willExpireSoon: () => expiringSoon,
          },
        },
        {
          provide: TokenRefreshService,
          useValue: {
            refresh: () =>
              defer(() => {
                refreshCalls++;
                return renewal;
              }),
          },
        },
      ],
    });
  });

  const run = async (url: string): Promise<GuardResult> => {
    const result: MaybeAsync<GuardResult> = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
    if (isObservable(result)) {
      return firstValueFrom(result);
    }
    return result;
  };

  const serialized = (result: GuardResult): string => {
    expect(result).toBeInstanceOf(UrlTree);
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  };

  const loginFor = (url: string): string =>
    TestBed.inject(Router).serializeUrl(
      TestBed.inject(Router).createUrlTree(['/auth/login'], {
        queryParams: { redirectTo: url },
      }),
    );

  it('sends a signed-out user to sign in, remembering the page they asked for', async () => {
    authenticated = false;

    const result = await run('/profile?tab=teams');

    expect(serialized(result)).toBe(loginFor('/profile?tab=teams'));
    expect(serialized(result)).toBe('/auth/login?redirectTo=%2Fprofile%3Ftab%3Dteams');
    expect(refreshCalls).toBe(0);
  });

  it('lets a valid session through without renewing it', async () => {
    const result = await run('/profile');

    expect(result).toBe(true);
    expect(refreshCalls).toBe(0);
  });

  it('renews a session about to expire and then lets the user through', async () => {
    expiringSoon = true;

    const result = await run('/profile');

    expect(result).toBe(true);
    expect(refreshCalls).toBe(1);
  });

  it('sends the user to sign in when a session about to expire cannot be renewed', async () => {
    expiringSoon = true;
    renewal = throwError(() => new Error('refresh token revoked'));

    const result = await run('/teams/42');

    expect(serialized(result)).toBe(loginFor('/teams/42'));
    expect(refreshCalls).toBe(1);
  });
});
