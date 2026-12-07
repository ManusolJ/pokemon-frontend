import { authGuard } from '@core/guards/auth.guard';

import { TokenService } from './token.service';
import { SessionExpiryService } from './session-expiry.service';

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

@Component({ template: '' })
class BlankPage {}

/**
 * A session the API won't renew is over, but that only matters to pages that need a signed-in
 * user. Public pages keep working signed out.
 */
describe('SessionExpiryService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'pokedex', component: BlankPage },
          { path: 'profile', canActivate: [authGuard], component: BlankPage },
          { path: 'auth/login', component: BlankPage },
        ]),
      ],
    });
    TestBed.inject(TokenService).setTokens({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 900_000,
    });
  });

  const open = async (url: string) => {
    await TestBed.inject(Router).navigateByUrl(url);
    return TestBed.inject(SessionExpiryService);
  };

  it('signs out in place on a public page', async () => {
    const session = await open('/pokedex');

    session.end();

    expect(TestBed.inject(TokenService).isAuthenticated()).toBe(false);
    expect(TestBed.inject(TokenService).hasRefreshToken()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/pokedex');
  });

  it('sends the user to sign in from a page that needs it, and back afterwards', async () => {
    const session = await open('/profile');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

    session.end();

    expect(navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { redirectTo: '/profile' },
    });
  });

  it('acts once when several requests report the same ended session', async () => {
    const session = await open('/profile');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

    session.end();
    session.end();
    session.end();

    expect(navigate).toHaveBeenCalledTimes(1);
  });
});
