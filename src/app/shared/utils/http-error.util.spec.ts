import { describeHttpError, isMissingResource } from './http-error.util';

import { HttpErrorResponse } from '@angular/common/http';

/**
 * Users see the most specific explanation the API gave: a field error first, then the API's
 * message, and only then a generic fallback. Unknown failures never surface raw details.
 */
describe('describeHttpError', () => {
  const FALLBACK = 'Something went wrong. Please try again.';

  const httpError = (status: number, error: unknown = null) =>
    new HttpErrorResponse({ status, error, url: '/api/test' });

  it('prefers a field error over the general message', () => {
    const error = httpError(400, {
      message: 'Validation failed',
      fieldErrors: { username: 'That username is taken.' },
    });

    expect(describeHttpError(error)).toBe('That username is taken.');
  });

  it('falls back to the API message when there are no field errors', () => {
    expect(describeHttpError(httpError(409, { message: 'Team name already used.' }))).toBe(
      'Team name already used.',
    );
    expect(
      describeHttpError(httpError(400, { message: 'Bad request body.', fieldErrors: {} })),
    ).toBe('Bad request body.');
  });

  it('uses the fallback when the API explains nothing', () => {
    expect(describeHttpError(httpError(400))).toBe(FALLBACK);
    expect(describeHttpError(httpError(404, {}))).toBe(FALLBACK);
    expect(describeHttpError(httpError(400, 'plain text body'))).toBe(FALLBACK);
  });

  it('uses a caller-supplied fallback', () => {
    expect(describeHttpError(httpError(404), 'Team not found.')).toBe('Team not found.');
  });

  it('uses the fallback for anything that is not an HTTP error', () => {
    expect(describeHttpError(new Error('boom'))).toBe(FALLBACK);
    expect(describeHttpError('boom')).toBe(FALLBACK);
    expect(describeHttpError(undefined)).toBe(FALLBACK);
    expect(describeHttpError({ status: 400, error: { message: 'fake' } }, 'Nope.')).toBe('Nope.');
  });

  it('explains an unreachable server', () => {
    expect(describeHttpError(httpError(0, { message: 'ignored' }))).toBe(
      "Can't reach the server. Check your connection and try again.",
    );
  });

  it('asks the user to wait when rate limited', () => {
    expect(describeHttpError(httpError(429, { message: 'ignored' }))).toBe(
      'Too many attempts. Wait a minute and try again.',
    );
  });

  it('hides server error details behind a generic message', () => {
    for (const status of [500, 502, 503]) {
      expect(
        describeHttpError(httpError(status, { message: 'NullPointerException at line 42' })),
      ).toBe('Something went wrong on our side. Please try again later.');
    }
  });

  it('uses the fallback when the body has only blank or non-text messages', () => {
    expect(describeHttpError(httpError(400, { message: '' }), 'Try again')).toBe('Try again');
    expect(describeHttpError(httpError(400, { fieldErrors: { name: ' ' } }), 'Try again')).toBe(
      'Try again',
    );
    expect(describeHttpError(httpError(400, { message: { nested: true } }), 'Try again')).toBe(
      'Try again',
    );
  });
});

/**
 * A Pokédex or team page asks search engines to drop it only when the API says it isn't there.
 * A crawler that hits a timeout or a server error mid-render must not deindex a good page.
 */
describe('isMissingResource', () => {
  const httpError = (status: number) => new HttpErrorResponse({ status, url: '/api/test' });

  it('is true when the API says the thing is missing or not visible', () => {
    for (const status of [403, 404, 410]) {
      expect(isMissingResource(httpError(status))).toBe(true);
    }
  });

  it('is false when the request failed for any other reason', () => {
    for (const status of [0, 401, 408, 429, 500, 502, 503, 504]) {
      expect(isMissingResource(httpError(status))).toBe(false);
    }
    expect(isMissingResource(new Error('timeout'))).toBe(false);
    expect(isMissingResource(undefined)).toBe(false);
  });

  it('looks through the wrapper a resource puts around a non-Error value', () => {
    expect(isMissingResource(new Error('wrapped', { cause: httpError(404) }))).toBe(true);
    expect(isMissingResource(new Error('wrapped', { cause: httpError(503) }))).toBe(false);
  });
});
