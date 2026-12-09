import { PokemonType } from '@shared/enums/pokemon-types.enum';
import { TYPE_COLORS } from '@shared/constants/type-colors.constants';

import { getTypeColor } from './get-type-color.util';

/** Every type chip and accent is painted from this lookup; a missing type must stay neutral. */
describe('getTypeColor', () => {
  it('returns the palette colour of a known type', () => {
    expect(getTypeColor('fire')).toBe('#EE8130');
    expect(getTypeColor(PokemonType.WATER)).toBe('#6390F0');
  });

  it('has a colour for every Pokemon type', () => {
    for (const type of Object.values(PokemonType)) {
      expect(getTypeColor(type)).toBe(TYPE_COLORS[type]);
    }
  });

  it('falls back to the muted colour when there is no type', () => {
    expect(getTypeColor(null)).toBe('var(--color-muted)');
    expect(getTypeColor(undefined)).toBe('var(--color-muted)');
    expect(getTypeColor('')).toBe('var(--color-muted)');
  });

  it('falls back to the neutral colour for a name that is not a type', () => {
    expect(getTypeColor('stellar')).toBe(getTypeColor(null));
    expect(getTypeColor('Fire')).toBe(getTypeColor(null));
  });
});
