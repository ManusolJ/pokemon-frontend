import {
  rulesFor,
  memberStats,
  convertMember,
  evsToStatPoints,
  statPointsToEvs,
  describeGameChange,
} from './game-rules.util';

import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

const spread = (hp: number, atk: number, def: number, spa: number, spd: number, spe: number) =>
  ({
    hp,
    attack: atk,
    defense: def,
    specialAttack: spa,
    specialDefense: spd,
    speed: spe,
  }) as StatSpread;

const total = (s: StatSpread) => Object.values(s).reduce((a, b) => a + b, 0);

const adamant = {
  id: 3,
  name: 'adamant',
  increasedStat: 'ATTACK',
  decreasedStat: 'SPECIAL_ATTACK',
};

function garchomp(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    name: 'garchomp',
    baseStats: spread(108, 130, 95, 80, 85, 102),
    evs: spread(4, 252, 0, 0, 0, 252),
    ivs: spread(31, 31, 31, 31, 31, 31),
    level: 50,
    nature: adamant,
    teraType: { id: 9, name: 'steel' },
    ...overrides,
  } as unknown as TeamMember;
}

describe('memberStats', () => {
  it('uses the main-series formula for Scarlet/Violet', () => {
    expect(memberStats(garchomp(), rulesFor('SV'))).toEqual(spread(184, 200, 115, 90, 105, 154));
  });

  it('uses base + points + 20 (and + 75 for HP) for Champions', () => {
    const member = garchomp({ evs: spread(1, 32, 0, 0, 0, 32) });

    expect(memberStats(member, rulesFor('CHAMPIONS'))).toEqual(spread(184, 200, 115, 90, 105, 154));
  });

  it('gives a Free build Scarlet/Violet rules', () => {
    expect(rulesFor(null).game).toBe('SV');
  });
});

describe('converting spreads', () => {
  it('turns EVs into Stat Points that give the same level-50 stats', () => {
    expect(evsToStatPoints(spread(4, 252, 0, 0, 0, 252))).toEqual(spread(1, 32, 0, 0, 0, 32));
    expect(evsToStatPoints(spread(244, 12, 0, 0, 252, 0))).toEqual(spread(31, 2, 0, 0, 32, 0));
  });

  it('always fits a legal EV spread within 66 Stat Points', () => {
    const awkward = spread(84, 84, 84, 84, 84, 84);
    expect(total(evsToStatPoints(awkward))).toBeLessThanOrEqual(66);
  });

  it('turns Stat Points back into EVs, trimming the smallest when they pass 510', () => {
    expect(statPointsToEvs(spread(1, 32, 0, 0, 0, 32))).toEqual(spread(4, 252, 0, 0, 0, 252));

    const evs = statPointsToEvs(spread(2, 32, 0, 0, 0, 32));
    expect(total(evs)).toBe(510);
    expect(evs).toEqual(spread(6, 252, 0, 0, 0, 252));
  });
});

describe('convertMember', () => {
  it('fits a member to Champions: points, level 50, IVs of 31, no Tera', () => {
    const converted = convertMember(
      garchomp({ level: 100, ivs: spread(31, 0, 31, 31, 31, 31) }),
      'SV',
      'CHAMPIONS',
    );

    expect(converted.evs).toEqual(spread(1, 32, 0, 0, 0, 32));
    expect(converted.level).toBe(50);
    expect(converted.ivs).toEqual(spread(31, 31, 31, 31, 31, 31));
    expect(converted.teraType).toBeNull();
  });

  it('keeps IVs when going back to Scarlet/Violet, where players set them', () => {
    const member = garchomp({ ivs: spread(31, 31, 31, 31, 31, 31) });
    expect(convertMember(member, 'CHAMPIONS', 'SV').ivs).toEqual(member.ivs);
  });

  it('leaves a member alone when the game stays the same', () => {
    const member = garchomp();
    expect(convertMember(member, 'SV', 'SV')).toBe(member);
  });
});

describe('describeGameChange', () => {
  it('lists every change the switch makes', () => {
    expect(describeGameChange([garchomp({ level: 100 }), null], 'SV', 'CHAMPIONS')).toEqual([
      'EVs become Stat Points (252 → 32, 4 → 1).',
      'Tera types are removed: Champions has no Terastallization.',
      "Every Pokémon's level becomes 50.",
    ]);
  });

  it('mentions IVs only when some are below 31', () => {
    const lowAttack = garchomp({ ivs: spread(31, 0, 31, 31, 31, 31) });
    expect(describeGameChange([lowAttack], 'SV', 'CHAMPIONS')).toContain(
      'Every IV becomes 31: Champions has no IVs to set.',
    );
  });

  it('has nothing to say about an empty team or the same game', () => {
    expect(describeGameChange([null, null], 'SV', 'CHAMPIONS')).toEqual([]);
    expect(describeGameChange([garchomp()], 'CHAMPIONS', 'CHAMPIONS')).toEqual([]);
  });
});
