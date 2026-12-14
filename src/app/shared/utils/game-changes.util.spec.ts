import { championsDifferences } from './game-changes.util';

import { GameMoveChange } from '@shared/interfaces/pokemon/game/game-move-change.interface';

const noChange: Omit<GameMoveChange, 'moveName'> = {
  power: null,
  accuracy: null,
  pp: null,
  effectChance: null,
  typeName: null,
  shortEffect: null,
};

const moonblast = {
  power: 95,
  accuracy: 100,
  pp: 15,
  effectChance: 30,
  type: { id: 18, name: 'fairy' },
};

describe('championsDifferences', () => {
  it('lists the fields Champions changes, before and after', () => {
    const change = { ...noChange, moveName: 'moonblast', effectChance: 10 };

    expect(championsDifferences(moonblast, change)).toEqual([
      { label: 'Effect rate', before: '30%', after: '10%' },
    ]);
  });

  it('applies the 20 PP cap to moves without a stored change', () => {
    const tackle = { ...moonblast, power: 40, pp: 35, effectChance: null };

    expect(championsDifferences(tackle, null)).toEqual([
      { label: 'PP', before: '35', after: '20' },
    ]);
  });

  it('prefers a stored PP over the cap, and leaves out values that end up the same', () => {
    const protect = { ...moonblast, power: null, accuracy: null, pp: 10, effectChance: null };
    const change = { ...noChange, moveName: 'protect', pp: 5, accuracy: null };

    expect(championsDifferences(protect, change)).toEqual([
      { label: 'PP', before: '10', after: '5' },
    ]);
    expect(championsDifferences(moonblast, null)).toEqual([]);
  });

  it('shows a type change with readable names', () => {
    const growth = {
      ...moonblast,
      power: null,
      accuracy: null,
      pp: 20,
      effectChance: null,
      type: { id: 1, name: 'normal' },
    };

    expect(
      championsDifferences(growth, { ...noChange, moveName: 'growth', typeName: 'grass' }),
    ).toEqual([{ label: 'Type', before: 'Normal', after: 'Grass' }]);
  });
});
