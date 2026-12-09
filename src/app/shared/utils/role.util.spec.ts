import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';
import { ItemSummary } from '@shared/interfaces/pokemon/item/item-summary.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

import { classifyRole } from './role.util';

/**
 * Every member gets exactly one role. Move- and item-based rules are tried in a fixed order and
 * the first match wins; only when none applies does the base-stat shape decide.
 */
describe('classifyRole', () => {
  // Every stat below every threshold: classifies as Versatile unless a test raises something.
  const AVERAGE: StatSpread = {
    hp: 80,
    attack: 80,
    defense: 80,
    specialAttack: 80,
    specialDefense: 80,
    speed: 80,
  };

  const member = (
    stats: Partial<StatSpread> = {},
    moves: Array<string | null> = [],
    item: string | null = null,
  ) =>
    ({
      baseStats: { ...AVERAGE, ...stats },
      moves: moves.map((name) => (name === null ? null : ({ name } as unknown as MoveRead))),
      item: item === null ? null : ({ name: item } as unknown as ItemSummary),
    }) as unknown as TeamMember;

  const roleOf = (...args: Parameters<typeof member>) => classifyRole(member(...args)).key;

  it('returns the label and tone that belong to the role', () => {
    expect(classifyRole(member({ attack: 100, speed: 95 }))).toEqual({
      key: 'physical-sweeper',
      label: 'Physical Sweeper',
      tone: 'physical',
    });
    expect(classifyRole(member())).toEqual({
      key: 'versatile',
      label: 'Versatile',
      tone: 'utility',
    });
  });

  it('handles a member with no item and empty move slots', () => {
    expect(roleOf({}, [null, null, null, null], null)).toBe('versatile');
  });

  it('matches move and item names written as display names', () => {
    expect(roleOf({}, ['Stealth Rock'])).toBe('hazard-setter');
    expect(roleOf({}, ['STEALTH   ROCK'])).toBe('hazard-setter');
    expect(roleOf({ attack: 100 }, [], 'Choice Scarf')).toBe('choice-scarfer');
  });

  describe('choice scarfer', () => {
    it('needs at least one strong attacking stat', () => {
      expect(roleOf({ attack: 100 }, [], 'choice-scarf')).toBe('choice-scarfer');
      expect(roleOf({ specialAttack: 100 }, [], 'choice-scarf')).toBe('choice-scarfer');
      expect(roleOf({ attack: 99, specialAttack: 99 }, [], 'choice-scarf')).toBe('versatile');
    });

    it('wins over every move-based role', () => {
      expect(roleOf({ attack: 100 }, ['stealth-rock', 'swords-dance'], 'choice-scarf')).toBe(
        'choice-scarfer',
      );
    });
  });

  describe('hazards', () => {
    const suicideLeadMoves = ['stealth-rock', 'explosion'];

    it('makes a fast, frail setter with a self-KO move a suicide lead', () => {
      expect(roleOf({ hp: 89, speed: 95 }, suicideLeadMoves)).toBe('suicide-lead');
    });

    it('falls back to hazard setter when the lead is too slow, too bulky or cannot faint itself', () => {
      expect(roleOf({ hp: 89, speed: 94 }, suicideLeadMoves)).toBe('hazard-setter');
      expect(roleOf({ hp: 90, speed: 95 }, suicideLeadMoves)).toBe('hazard-setter');
      expect(roleOf({ hp: 89, speed: 95 }, ['stealth-rock'])).toBe('hazard-setter');
    });

    it('prefers hazard setter over hazard control', () => {
      expect(roleOf({}, ['defog', 'spikes'])).toBe('hazard-setter');
    });

    it('prefers hazard control over cleric', () => {
      expect(roleOf({}, ['rapid-spin', 'wish'])).toBe('hazard-control');
    });

    it('reads Tidy Up as hazard control even though it is also a setup move', () => {
      expect(roleOf({ attack: 100 }, ['tidy-up'])).toBe('hazard-control');
    });
  });

  describe('support moves', () => {
    it('prefers cleric over screens', () => {
      expect(roleOf({}, ['heal-bell', 'reflect'])).toBe('cleric');
    });

    it('makes a screens user a screens setter only when it has no offense', () => {
      expect(roleOf({}, ['light-screen'])).toBe('screens-setter');
      expect(roleOf({ specialAttack: 100 }, ['light-screen'])).toBe('versatile');
    });

    it('prefers trapper over phazer', () => {
      expect(roleOf({ hp: 90 }, ['mean-look', 'roar'])).toBe('trapper');
    });

    it('makes a phazing move a phazer role only on a bulky member', () => {
      expect(roleOf({ hp: 90 }, ['whirlwind'])).toBe('phazer');
      expect(roleOf({ hp: 89 }, ['whirlwind'])).toBe('versatile');
    });

    it('makes a taunt user a stallbreaker only when it is fast and has offense', () => {
      expect(roleOf({ attack: 100, speed: 95 }, ['taunt'])).toBe('stallbreaker');
      expect(roleOf({ attack: 100, speed: 94 }, ['taunt'])).toBe('versatile');
      expect(roleOf({ speed: 95 }, ['taunt'])).toBe('versatile');
    });

    it('prefers stallbreaker over setup sweeper', () => {
      expect(roleOf({ attack: 100, speed: 95 }, ['taunt', 'swords-dance'])).toBe('stallbreaker');
    });
  });

  describe('setup sweeper', () => {
    it('needs a setup move and a strong attacking stat, but not speed', () => {
      expect(roleOf({ attack: 100, speed: 50 }, ['swords-dance'])).toBe('setup-sweeper');
      expect(roleOf({ specialAttack: 100 }, ['calm-mind'])).toBe('setup-sweeper');
      expect(roleOf({}, ['swords-dance'])).toBe('versatile');
    });
  });

  describe('pivot', () => {
    it('makes a pivot move a pivot role on a member that would otherwise be versatile', () => {
      expect(roleOf({}, ['u-turn'])).toBe('pivot');
    });

    it('makes a pivot move a pivot role on a member that would otherwise be a tank', () => {
      expect(roleOf({ hp: 90, attack: 100, defense: 95 }, ['volt-switch'])).toBe('pivot');
    });

    it('leaves sweepers and walls with their stat role', () => {
      expect(roleOf({ attack: 100, speed: 95 }, ['u-turn'])).toBe('physical-sweeper');
      expect(roleOf({ hp: 90, defense: 95 }, ['teleport'])).toBe('physical-wall');
    });

    it('wins over the choice wallbreaker rule', () => {
      expect(roleOf({ attack: 100 }, ['u-turn'], 'choice-band')).toBe('pivot');
    });
  });

  describe('choice wallbreaker', () => {
    it('makes a slow Choice Band or Choice Specs attacker a wallbreaker', () => {
      expect(roleOf({ attack: 100, speed: 94 }, [], 'choice-band')).toBe('wallbreaker');
      expect(roleOf({ specialAttack: 100, speed: 94 }, [], 'choice-specs')).toBe('wallbreaker');
    });

    it('leaves a fast or non-attacking choice user to its stat role', () => {
      expect(roleOf({ attack: 100, speed: 95 }, [], 'choice-band')).toBe('physical-sweeper');
      expect(roleOf({}, [], 'choice-specs')).toBe('versatile');
    });
  });

  describe('stat-based fallback', () => {
    it('makes a bulky member without offense a wall matching its defenses', () => {
      expect(roleOf({ hp: 90, defense: 95, specialDefense: 95 })).toBe('mixed-wall');
      expect(roleOf({ hp: 90, defense: 95, specialDefense: 94 })).toBe('physical-wall');
      expect(roleOf({ hp: 90, defense: 94, specialDefense: 95 })).toBe('special-wall');
    });

    it('does not call a member a wall without the HP or the defenses for it', () => {
      expect(roleOf({ hp: 89, defense: 95, specialDefense: 95 })).toBe('versatile');
      expect(roleOf({ hp: 90 })).toBe('versatile');
    });

    it('makes a bulky member with offense and a good defense a tank, even when fast', () => {
      expect(roleOf({ hp: 90, attack: 100, defense: 95 })).toBe('tank');
      expect(roleOf({ hp: 90, specialAttack: 100, specialDefense: 95, speed: 100 })).toBe('tank');
    });

    it('makes a fast attacker a sweeper of the matching kind', () => {
      expect(roleOf({ attack: 100, speed: 95 })).toBe('physical-sweeper');
      expect(roleOf({ specialAttack: 100, speed: 95 })).toBe('special-sweeper');
      expect(roleOf({ attack: 100, specialAttack: 100, speed: 95 })).toBe('mixed-sweeper');
    });

    it('makes a slow member with a huge attacking stat a wallbreaker', () => {
      expect(roleOf({ attack: 130 })).toBe('wallbreaker');
      expect(roleOf({ specialAttack: 130 })).toBe('wallbreaker');
      expect(roleOf({ attack: 129 })).toBe('versatile');
    });

    it('calls a fast member without offense versatile', () => {
      expect(roleOf({ speed: 150 })).toBe('versatile');
    });
  });
});
