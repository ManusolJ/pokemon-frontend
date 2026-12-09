import { NatureRead } from '@shared/interfaces/pokemon/nature/nature-read.interface';

import { natureEffect } from './nature.util';

/** Neutral natures arrive with both stats null; everything that applies a nature relies on this. */
describe('natureEffect', () => {
  const nature = (
    increasedStat: NatureRead['increasedStat'],
    decreasedStat: NatureRead['decreasedStat'],
  ) => ({ id: 1, name: 'test', increasedStat, decreasedStat }) as NatureRead;

  it('names the raised and lowered stat of a boosting nature', () => {
    expect(natureEffect(nature('ATTACK', 'SPECIAL_ATTACK'))).toEqual({
      up: 'ATTACK',
      down: 'SPECIAL_ATTACK',
    });
  });

  it('has no effect for a neutral nature, or no nature at all', () => {
    expect(natureEffect(nature(null, null))).toBeNull();
    expect(natureEffect(null)).toBeNull();
    expect(natureEffect(undefined)).toBeNull();
  });

  it('treats a nature that raises and lowers the same stat as neutral', () => {
    expect(natureEffect(nature('SPEED', 'SPEED'))).toBeNull();
  });
});
