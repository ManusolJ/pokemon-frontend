import { displayName } from './display-name.util';

/** API slugs are shown to people as capitalised words. */
describe('displayName', () => {
  it('turns a hyphenated slug into capitalised words', () => {
    expect(displayName('mr-mime')).toBe('Mr Mime');
    expect(displayName('choice-scarf')).toBe('Choice Scarf');
  });

  it('treats underscores as word breaks too', () => {
    expect(displayName('solar_power')).toBe('Solar Power');
  });

  it('capitalises a single word', () => {
    expect(displayName('pikachu')).toBe('Pikachu');
  });

  it('keeps an empty slug empty', () => {
    expect(displayName('')).toBe('');
  });
});
