import { environment } from '@environments/environment';

import { TokenService } from '@core/services/token.service';
import { SessionExpiryService } from '@core/services/session-expiry.service';
import { TokenRefreshService } from '@core/services/token-refresh.service';

import { catchError, of, switchMap, throwError } from 'rxjs';

import { inject } from '@angular/core';

import {
  HttpRequest,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpErrorResponse,
} from '@angular/common/http';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(TokenService);
  const sessionExpiry = inject(SessionExpiryService);
  const refreshService = inject(TokenRefreshService);

  if (!req.url.startsWith(environment.apiUrl) || req.url.includes('/auth/')) {
    return next(req);
  }

  const token = tokenService.getAccessToken();

  if (!token) {
    return next(req);
  }

  if (tokenService.willExpireSoon() && tokenService.hasRefreshToken()) {
    return refreshAndRetry(req, next, refreshService, sessionExpiry);
  }

  return next(addToken(req, token)).pipe(
    catchError((error) => {
      const unauthorized = error instanceof HttpErrorResponse && error.status === 401;

      if (unauthorized && tokenService.hasRefreshToken()) {
        return refreshAndRetry(req, next, refreshService, sessionExpiry);
      }

      return throwError(() => error);
    }),
  );
};

function addToken(req: HttpRequest<unknown>, token: string) {
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}

/**
 * Renews the session and sends the request with the new token. When the API refuses to renew,
 * the session is over: it is ended once, and the request goes out without a token, so a public
 * read still succeeds and a private one fails with 401. A network or server failure leaves the
 * session as it is and passes the error on.
 */
function refreshAndRetry(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  refreshService: TokenRefreshService,
  sessionExpiry: SessionExpiryService,
) {
  return refreshService.refresh().pipe(
    catchError((error: unknown) => {
      if (isTransient(error)) {
        return throwError(() => error);
      }
      sessionExpiry.end();
      return of(null);
    }),
    switchMap((accessToken) => next(accessToken === null ? req : addToken(req, accessToken))),
  );
}

function isTransient(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);
}
