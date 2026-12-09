import { environment } from '@environments/environment';

import { silentErrors } from '@core/http/http-context';

import { ErrorResponse } from '@shared/interfaces/misc/error-response.interface';

import { errorInterceptor } from './error.interceptor';

import { MessageService, ToastMessageOptions } from 'primeng/api';

import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpContext,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';

/**
 * A failed request tells the user what went wrong exactly once, with a toast matched to the kind
 * of failure, unless the caller handles it itself; either way the caller still receives the error.
 */
describe('errorInterceptor', () => {
  const pokemonUrl = `${environment.apiUrl}/pokemon/species/garchomp`;
  const loginUrl = `${environment.apiUrl}/auth/login`;

  let toasts: ToastMessageOptions[];

  beforeEach(() => {
    toasts = [];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: MessageService,
          useValue: { add: (message: ToastMessageOptions) => toasts.push(message) },
        },
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const http = () => TestBed.inject(HttpTestingController);

  const get = (url = pokemonUrl, context?: HttpContext) => {
    const results: { body?: unknown; error?: unknown } = {};
    TestBed.inject(HttpClient)
      .get(url, { context })
      .subscribe({
        next: (body) => (results.body = body),
        error: (error) => (results.error = error),
      });
    return results;
  };

  const failWith = (status: number, body: Parameters<TestRequest['flush']>[0], url = pokemonUrl) =>
    http().expectOne(url).flush(body, { status, statusText: 'Failure' });

  const apiError = (overrides: Partial<ErrorResponse> = {}): ErrorResponse => ({
    path: '/api/pokemon/species/garchomp',
    error: 'Not Found',
    status: 404,
    message: 'No species named garchomp',
    ...overrides,
  });

  const expectRethrown = (results: { error?: unknown }, status: number) => {
    expect(results.error).toBeInstanceOf(HttpErrorResponse);
    expect((results.error as HttpErrorResponse).status).toBe(status);
  };

  it('lets successful responses through without a toast', () => {
    const results = get();

    http().expectOne(pokemonUrl).flush({ name: 'garchomp' });

    expect(results.body).toEqual({ name: 'garchomp' });
    expect(results.error).toBeUndefined();
    expect(toasts).toEqual([]);
  });

  describe('silent requests', () => {
    it('shows no toast when the caller asked for silent errors', () => {
      const results = get(pokemonUrl, silentErrors());

      failWith(500, apiError({ error: 'Internal Server Error', status: 500 }));

      expect(toasts).toEqual([]);
      expectRethrown(results, 500);
    });

    it('stays silent for every kind of failure, including validation errors', () => {
      const results = get(pokemonUrl, silentErrors());

      failWith(400, apiError({ status: 400, fieldErrors: { name: 'required' } }));

      expect(toasts).toEqual([]);
      expectRethrown(results, 400);
    });
  });

  describe('unauthorised responses', () => {
    it('stays silent on a 401 outside the auth endpoints, leaving it to the session handling', () => {
      const results = get();

      failWith(401, apiError({ error: 'Unauthorized', status: 401 }));

      expect(toasts).toEqual([]);
      expectRethrown(results, 401);
    });

    it('shows a toast on a 401 from an auth endpoint, such as wrong credentials', () => {
      const results = get(loginUrl);

      failWith(
        401,
        apiError({ error: 'Unauthorized', status: 401, message: 'Bad credentials' }),
        loginUrl,
      );

      expect(toasts).toEqual([
        {
          severity: 'error',
          summary: 'Unauthorized',
          detail: 'Bad credentials',
          life: 4000,
        },
      ]);
      expectRethrown(results, 401);
    });
  });

  describe('unreachable server', () => {
    it('shows a connection toast when the request never reaches the server', () => {
      const results = get();

      http().expectOne(pokemonUrl).error(new ProgressEvent('error'));

      expect(toasts).toEqual([
        {
          severity: 'error',
          summary: 'Connection Error',
          detail: 'Unable to reach the server. Check your internet connection.',
          life: 5000,
        },
      ]);
      expectRethrown(results, 0);
    });
  });

  describe('bodies that are not the API error shape', () => {
    it('falls back to plain text when the body fields are not text', () => {
      const results = get();

      failWith(404, { error: { name: 'SyntaxError' }, message: '' });

      expect(toasts).toEqual([
        expect.objectContaining({ summary: 'Error', detail: 'Something went wrong' }),
      ]);
      expectRethrown(results, 404);
    });
  });

  describe('server errors', () => {
    it('uses the error name from the body as the summary of a 5xx toast', () => {
      const results = get();

      failWith(503, apiError({ error: 'Service Unavailable', status: 503, message: 'down' }));

      expect(toasts).toEqual([
        {
          severity: 'error',
          summary: 'Service Unavailable',
          detail: 'Something went wrong on our end. Please try again later.',
          life: 5000,
        },
      ]);
      expectRethrown(results, 503);
    });

    it('falls back to a generic summary when a 5xx has no body', () => {
      const results = get();

      failWith(500, null);

      expect(toasts).toEqual([
        {
          severity: 'error',
          summary: 'Server Error',
          detail: 'Something went wrong on our end. Please try again later.',
          life: 5000,
        },
      ]);
      expectRethrown(results, 500);
    });

    it('falls back to a generic summary when a 5xx body is plain text', () => {
      const results = get();

      failWith(502, '<html>Bad Gateway</html>');

      expect(toasts).toHaveLength(1);
      expect(toasts[0].summary).toBe('Server Error');
      expectRethrown(results, 502);
    });

    it('treats a 5xx as a server error even when the body lists field errors', () => {
      get();

      failWith(500, apiError({ error: 'Internal Server Error', fieldErrors: { name: 'x' } }));

      expect(toasts).toHaveLength(1);
      expect(toasts[0].summary).toBe('Internal Server Error');
      expect(toasts[0].severity).toBe('error');
    });
  });

  describe('validation errors', () => {
    it('summarises a single field error in the singular', () => {
      const results = get();

      failWith(
        400,
        apiError({ error: 'Bad Request', status: 400, fieldErrors: { name: 'must not be blank' } }),
      );

      expect(toasts).toEqual([
        {
          severity: 'warn',
          summary: 'Validation Error',
          detail: 'Form has 1 error.',
          life: 4000,
        },
      ]);
      expectRethrown(results, 400);
    });

    it('summarises several field errors in the plural', () => {
      get();

      failWith(
        400,
        apiError({
          error: 'Bad Request',
          status: 400,
          fieldErrors: { name: 'must not be blank', email: 'invalid', password: 'too short' },
        }),
      );

      expect(toasts).toHaveLength(1);
      expect(toasts[0].detail).toBe('Form has 3 errors.');
      expect(toasts[0].severity).toBe('warn');
    });

    it('shows the regular error toast when the field error list is empty', () => {
      get();

      failWith(
        400,
        apiError({ error: 'Bad Request', status: 400, message: 'Invalid team', fieldErrors: {} }),
      );

      expect(toasts).toEqual([
        { severity: 'error', summary: 'Bad Request', detail: 'Invalid team', life: 4000 },
      ]);
    });
  });

  describe('other client errors', () => {
    it.each([404, 409, 429])('shows a %i as a warning', (status) => {
      const results = get();

      failWith(status, apiError({ error: 'Heads up', status, message: 'Details here' }));

      expect(toasts).toEqual([
        { severity: 'warn', summary: 'Heads up', detail: 'Details here', life: 4000 },
      ]);
      expectRethrown(results, status);
    });

    it.each([400, 403, 422])('shows a %i as an error', (status) => {
      const results = get();

      failWith(status, apiError({ error: 'Nope', status, message: 'Not allowed' }));

      expect(toasts).toEqual([
        { severity: 'error', summary: 'Nope', detail: 'Not allowed', life: 4000 },
      ]);
      expectRethrown(results, status);
    });

    it('falls back to generic text when the body is null', () => {
      const results = get();

      failWith(404, null);

      expect(toasts).toEqual([
        { severity: 'warn', summary: 'Error', detail: 'Something went wrong', life: 4000 },
      ]);
      expectRethrown(results, 404);
    });

    it('falls back to generic text when the body is plain text', () => {
      const results = get();

      failWith(403, 'Forbidden');

      expect(toasts).toEqual([
        { severity: 'error', summary: 'Error', detail: 'Something went wrong', life: 4000 },
      ]);
      expectRethrown(results, 403);
    });

    it('shows exactly one toast per failed request', () => {
      get();
      failWith(409, apiError({ status: 409 }));

      get();
      failWith(429, apiError({ status: 429 }));

      expect(toasts).toHaveLength(2);
    });
  });
});
