import { isLegacyId } from './legacy-id.util';

describe('isLegacyId', () => {
  it('recognises the old numeric detail links', () => {
    expect(isLegacyId('445')).toBe(true);
  });

  it('treats slugs, including ones with digits, as names', () => {
    expect(isLegacyId('garchomp')).toBe(false);
    expect(isLegacyId('porygon2')).toBe(false);
    expect(isLegacyId('')).toBe(false);
  });
});
