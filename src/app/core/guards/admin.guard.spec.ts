import { AUTHORITY_ADMIN } from '@shared/constants/auth.constants';

import { TokenService } from '@core/services/token.service';
import { TokenRefreshService } from '@core/services/token-refresh.service';

import { adminGuard } from './admin.guard';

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
 * Admin pages open only for a session that is valid now or was just renewed, and whose current
 * token carries the admin authority. Signed-out users go to sign in and come back afterwards;
 * signed-in users without the authority go home.
 */
describe('adminGuard', () => {
  let authenticated: boolean;
  let expiringSoon: boolean;
  let roles: string[];
  let checkedRoles: string[];
  let refreshCalls: number;
  let renewal: Observable<string>;

  beforeEach(() => {
    authenticated = true;
    expiringSoon = false;
    roles = [AUTHORITY_ADMIN];
    checkedRoles = [];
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
            hasRole: (role: string) => {
              checkedRoles.push(role);
              return roles.includes(role);
            },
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
      adminGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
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

    const result = await run('/admin/users');

    expect(serialized(result)).toBe(loginFor('/admin/users'));
    expect(serialized(result)).toBe('/auth/login?redirectTo=%2Fadmin%2Fusers');
    expect(refreshCalls).toBe(0);
  });

  it('lets an admin with a valid session through without renewing it', async () => {
    const result = await run('/admin/users');

    expect(result).toBe(true);
    expect(checkedRoles).toEqual([AUTHORITY_ADMIN]);
    expect(refreshCalls).toBe(0);
  });

  it('sends a signed-in user without the admin authority home', async () => {
    roles = ['ROLE_USER'];

    const result = await run('/admin/users');

    expect(serialized(result)).toBe('/');
    expect(refreshCalls).toBe(0);
  });

  it('renews a session about to expire and then lets an admin through', async () => {
    expiringSoon = true;

    const result = await run('/admin/users');

    expect(result).toBe(true);
    expect(refreshCalls).toBe(1);
  });

  it('checks the role against the renewed token, not the one about to expire', async () => {
    expiringSoon = true;
    roles = [];
    renewal = defer(() => {
      expect(checkedRoles).toEqual([]);
      roles = [AUTHORITY_ADMIN];
      return of('fresh-access');
    });

    const result = await run('/admin/users');

    expect(result).toBe(true);
    expect(checkedRoles).toEqual([AUTHORITY_ADMIN]);
  });

  it('sends a non-admin home after renewing a session about to expire', async () => {
    expiringSoon = true;
    roles = ['ROLE_USER'];

    const result = await run('/admin/users');

    expect(serialized(result)).toBe('/');
    expect(refreshCalls).toBe(1);
  });

  it('sends the user to sign in when a session about to expire cannot be renewed', async () => {
    expiringSoon = true;
    renewal = throwError(() => new Error('refresh token revoked'));

    const result = await run('/admin/users');

    expect(serialized(result)).toBe(loginFor('/admin/users'));
    expect(checkedRoles).toEqual([]);
  });
});
