import { authGuard } from '@core/guards/auth.guard';
import { adminGuard } from '@core/guards/admin.guard';

import { TokenService } from './token.service';

import { inject, Injectable } from '@angular/core';

import { ActivatedRouteSnapshot, Router } from '@angular/router';

const LOGIN_PATH = '/auth/login';

/**
 * Ends a session the API will no longer renew: its refresh token expired, was revoked, or was
 * already spent.
 */
@Injectable({ providedIn: 'root' })
export class SessionExpiryService {
  private readonly router = inject(Router);
  private readonly tokenService = inject(TokenService);

  /**
   * Forgets the stored tokens and, only if the page on screen needs a signed-in user, sends the
   * user to sign in. A public page (the Pokédex, shared teams) simply carries on signed out.
   *
   * Every request that was waiting on the failed renewal calls this; only the first one does
   * anything. No logout request is sent: the API has already refused the refresh token, so there
   * is nothing left to revoke. The team-builder draft is kept, since the session ended on its own
   * rather than the user choosing to sign out.
   */
  end(): void {
    if (!this.tokenService.isAuthenticated() && !this.tokenService.hasRefreshToken()) {
      return;
    }

    this.tokenService.clearTokens();

    if (requiresSignIn(this.router.routerState.snapshot.root)) {
      void this.router.navigate([LOGIN_PATH], { queryParams: { redirectTo: this.router.url } });
    }
  }
}

/** Whether any route on the active branch is behind the sign-in or admin guard. */
function requiresSignIn(root: ActivatedRouteSnapshot): boolean {
  for (let route: ActivatedRouteSnapshot | null = root; route; route = route.firstChild) {
    const guards = route.routeConfig?.canActivate ?? [];
    if (guards.includes(authGuard) || guards.includes(adminGuard)) {
      return true;
    }
  }
  return false;
}
