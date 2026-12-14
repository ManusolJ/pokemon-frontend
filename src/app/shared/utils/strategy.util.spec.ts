import { memberLabel, memberSetMarkdown, spreadSummary, weakSpots } from './strategy.util';

import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { BucketCounts } from '@shared/interfaces/team-builder/analysis/bucket-counts.interface';

const noEvs = { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 };

function member(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    name: 'incineroar',
    nickname: '',
    item: { id: 1, name: 'sitrus-berry' },
    ability: { id: 2, name: 'intimidate' },
    nature: { id: 3, name: 'careful' },
    teraType: { id: 4, name: 'grass' },
    evs: { ...noEvs, hp: 252, attack: 4, specialDefense: 252 },
    moves: [{ id: 5, name: 'fake-out' }, null, { id: 6, name: 'parting-shot' }, null],
    ...overrides,
  } as unknown as TeamMember;
}

describe('memberLabel', () => {
  it('names the species, with the nickname first when there is one', () => {
    expect(memberLabel(member())).toBe('Incineroar');
    expect(memberLabel(member({ nickname: 'Kitty' }))).toBe('Kitty (Incineroar)');
  });
});

describe('spreadSummary', () => {
  it('lists the stats with EVs in, in stat order', () => {
    expect(spreadSummary(member().evs)).toBe('252 HP / 4 Atk / 252 SpD');
    expect(spreadSummary(noEvs)).toBe('');
  });
});

describe('memberSetMarkdown', () => {
  it('quotes the whole set', () => {
    expect(memberSetMarkdown(member())).toBe(
      [
        '**Incineroar** @ Sitrus Berry',
        '- Intimidate · Careful Nature · Tera Grass',
        '- 252 HP / 4 Atk / 252 SpD',
        '- Fake Out / Parting Shot',
      ].join('\n'),
    );
  });

  it('leaves out what the set lacks', () => {
    const bare = member({ item: null, nature: null, teraType: null, evs: noEvs, moves: [null] });
    expect(memberSetMarkdown(bare)).toBe('**Incineroar**\n- Intimidate');
  });
});

describe('weakSpots', () => {
  const type = (id: number, name: string) => ({ id, name }) as TypeRead;
  const counts = (weak: number, resist: number, immune = 0): BucketCounts => ({
    super: weak,
    resist,
    immune,
    neutral: 0,
  });
  const types = [type(1, 'ground'), type(2, 'ice'), type(3, 'fire'), type(4, 'water')];

  it('keeps types that hit several members and more than take them well, worst first', () => {
    const coverage = new Map([
      ['ground', counts(3, 0, 1)],
      ['ice', counts(4, 0)],
      ['fire', counts(2, 2)],
      ['water', counts(1, 0)],
    ]);

    expect(
      weakSpots(coverage, types).map((spot) => [spot.type.name, spot.weak, spot.covered]),
    ).toEqual([
      ['ice', 4, 0],
      ['ground', 3, 1],
    ]);
  });
});
