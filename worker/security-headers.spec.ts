import { describe, expect, it } from 'vitest';

import headersFile from '../public/_headers?raw';

import { SECURITY_HEADERS } from './security-headers';

/** The `/*` block of `public/_headers`, which applies to every asset Cloudflare serves directly. */
function assetHeaders(): Record<string, string> {
  const block = headersFile.replace(/\r\n/g, '\n').split('\n\n')[0].split('\n');
  expect(block[0].trim()).toBe('/*');
  return Object.fromEntries(
    block.slice(1).map((line) => {
      const separator = line.indexOf(':');
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
    }),
  );
}

describe('SECURITY_HEADERS', () => {
  it('matches the headers public/_headers gives every asset, so worker pages are not less protected', () => {
    expect(SECURITY_HEADERS).toEqual(assetHeaders());
  });
});
