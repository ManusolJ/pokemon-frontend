import { environment } from '@environments/environment';

import { spriteUrl } from './sprite-url.util';

/** Sprite paths from the API are relative to the sprite host; a missing sprite yields no URL. */
describe('spriteUrl', () => {
  it('prefixes the path with the sprite host', () => {
    expect(spriteUrl('/pokemon/25.png')).toBe(`${environment.spritesBaseUrl}/pokemon/25.png`);
  });

  it('returns an empty string when there is no sprite', () => {
    expect(spriteUrl(null)).toBe('');
    expect(spriteUrl(undefined)).toBe('');
    expect(spriteUrl('')).toBe('');
  });
});
