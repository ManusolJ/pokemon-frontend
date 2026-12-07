import { environment } from '@environments/environment';

import { TokenService } from '@core/services/token.service';
import { SessionExpiryService } from '@core/services/session-expiry.service';
import { TokenRefreshService } from '@core/services/token-refresh.service';

import { jwtInterceptor } from './jwt.interceptor';

import { Observable, of, throwError } from 'rxjs';

import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

/**
 * When the API refuses to renew a session, a public read still has to work: the request goes out
 * again without a token instead of failing or sending the user to sign in.
 */
describe('jwtInterceptor', () => {
  const url = `${environment.apiUrl}/pokemon/species/garchomp`;

  let renewal: Observable<string>;
  let endedSessions: number;

  beforeEach(() => {
    endedSessions = 0;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        {
          provide: TokenService,
          useValue: {
            getAccessToken: () => 'expired-access',
            willExpireSoon: () => false,
            hasRefreshToken: () => true,
          },
        },
        { provide: TokenRefreshService, useValue: { refresh: () => renewal } },
        { provide: SessionExpiryService, useValue: { end: () => endedSessions++ } },
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const get = () => {
    const results: { body?: unknown; error?: unknown } = {};
    TestBed.inject(HttpClient)
      .get(url)
      .subscribe({
        next: (body) => (results.body = body),
        error: (error) => (results.error = error),
      });
    return results;
  };

  const http = () => TestBed.inject(HttpTestingController);

  const rejectWith401 = () =>
    http().expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });

  it('retries without a token once the session cannot be renewed', () => {
    renewal = throwError(() => new HttpErrorResponse({ status: 401 }));
    const results = get();

    rejectWith401();
    const retry = http().expectOne(url);
    retry.flush({ name: 'garchomp' });

    expect(retry.request.headers.has('Authorization')).toBe(false);
    expect(results.body).toEqual({ name: 'garchomp' });
    expect(endedSessions).toBe(1);
  });

  it('retries with the new token when renewal works', () => {
    renewal = of('fresh-access');
    const results = get();

    rejectWith401();
    const retry = http().expectOne(url);
    retry.flush({ name: 'garchomp' });

    expect(retry.request.headers.get('Authorization')).toBe('Bearer fresh-access');
    expect(results.body).toEqual({ name: 'garchomp' });
    expect(endedSessions).toBe(0);
  });

  it('keeps the session when renewal fails only because the API is unreachable', () => {
    renewal = throwError(() => new HttpErrorResponse({ status: 0 }));
    const results = get();

    rejectWith401();

    expect(results.error).toBeInstanceOf(HttpErrorResponse);
    expect(endedSessions).toBe(0);
  });
});
