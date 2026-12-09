const DEFAULT_REDIRECT = '/';
const PATH_PREFIX = '/';
const PROTOCOL_RELATIVE_PREFIX = '//';
const BACKSLASH = '\\';

/** ASCII control characters: below space, and DEL. */
const FIRST_PRINTABLE_CODE = 0x20;
const DELETE_CODE = 0x7f;

/** The in-app path to return to after sign-in, or `/` when the target isn't a safe same-site path. */
export function safeRedirect(target: string | null | undefined): string {
  if (!target || !target.startsWith(PATH_PREFIX) || leavesTheSite(target)) {
    return DEFAULT_REDIRECT;
  }
  return target;
}

/**
 * Whether a path would take the browser off the site. A second slash makes a protocol-relative
 * URL (`//evil.example`); browsers also read a backslash as a slash and drop tabs and newlines, so
 * `/\evil.example` and `/<tab>/evil.example` end up in the same place.
 */
function leavesTheSite(path: string): boolean {
  if (path.startsWith(PROTOCOL_RELATIVE_PREFIX)) {
    return true;
  }
  return [...path].some((char) => {
    const code = char.charCodeAt(0);
    return char === BACKSLASH || code < FIRST_PRINTABLE_CODE || code === DELETE_CODE;
  });
}
