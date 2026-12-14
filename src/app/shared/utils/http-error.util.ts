import { ErrorResponse } from '@shared/interfaces/misc/error-response.interface';

import { HttpErrorResponse } from '@angular/common/http';

export function describeHttpError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (error.status === 0) {
    return "Can't reach the server. Check your connection and try again.";
  }

  if (error.status === 429) {
    return 'Too many attempts. Wait a minute and try again.';
  }

  if (error.status >= 500) {
    return 'Something went wrong on our side. Please try again later.';
  }

  const body = error.error as Partial<ErrorResponse> | null;
  const fieldErrors = body?.fieldErrors ? Object.values(body.fieldErrors) : [];

  return nonBlankText(fieldErrors[0]) ?? nonBlankText(body?.message) ?? fallback;
}

const MISSING_STATUSES = new Set([403, 404, 410]);

/**
 * Whether the API said the thing asked for isn't there for this visitor, as opposed to failing to
 * answer. A page should only ask search engines to drop it in the first case: a timeout or a 5xx
 * while a crawler renders it would otherwise remove a good page from the index.
 */
export function isMissingResource(error: unknown): boolean {
  const cause = error instanceof Error && error.cause !== undefined ? error.cause : error;
  return cause instanceof HttpErrorResponse && MISSING_STATUSES.has(cause.status);
}

/**
 * `value` when it is text with something in it, otherwise `undefined`. Error bodies aren't always
 * the API's shape (a proxy's HTML page, an unparsable response), so their fields are checked
 * rather than trusted.
 */
export function nonBlankText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}
