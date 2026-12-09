import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { MoveCategory } from '@shared/interfaces/pokemon/move/move-category.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { EffectivenessChart } from '@shared/interfaces/team-builder/analysis/effectiveness-chart.interface';

import {
  bucketOf,
  effectivenessOf,
  isDamagingMove,
  getUniqueMoveTypes,
  buildDefensiveCoverage,
  buildBestOffensiveMultiplier,
} from './analysis.util';

/**
 * The coverage panels summarise a team against every type. A pair missing from the chart is a
 * neutral hit, an immunity stays an immunity, dual types multiply, and only damaging moves
 * count towards offense.
 */
describe('analysis util', () => {
  const rows: Record<string, Record<string, number>> = {
    normal: { ghost: 0, steel: 0.5 },
    fire: { grass: 2, steel: 2, fire: 0.5, water: 0.5 },
    water: { fire: 2, ground: 2, water: 0.5, grass: 0.5 },
    grass: { water: 2, ground: 2, fire: 0.5, grass: 0.5, steel: 0.5 },
    electric: { water: 2, ground: 0, grass: 0.5, electric: 0.5 },
    ground: { fire: 2, electric: 2, steel: 2, grass: 0.5 },
    ghost: { ghost: 2, normal: 0 },
    steel: { fire: 0.5, water: 0.5, electric: 0.5, steel: 0.5 },
  };
  const chart: EffectivenessChart = new Map(
    Object.entries(rows).map(([attacker, row]): [string, ReadonlyMap<string, number>] => [
      attacker,
      new Map(Object.entries(row)),
    ]),
  );

  const typeNames = ['Normal', 'Fire', 'Water', 'Grass', 'Electric', 'Ground', 'Steel', 'Ghost'];
  const allTypes: TypeRead[] = typeNames.map((name, index) => ({ id: index + 1, name }));

  const move = (name: string, type: string, category: MoveCategory) =>
    ({ id: 1, name, type: { id: 1, name: type }, category }) as unknown as MoveRead;

  const member = (primary: string, secondary: string | null, moves: Array<MoveRead | null> = []) =>
    ({
      primaryType: { id: 1, name: primary },
      secondaryType: secondary ? { id: 2, name: secondary } : null,
      moves,
    }) as unknown as TeamMember;

  describe('effectivenessOf', () => {
    it('reads the multiplier from the chart, whatever the casing of the names', () => {
      expect(effectivenessOf(chart, 'Fire', 'GRASS')).toBe(2);
      expect(effectivenessOf(chart, 'water', 'grass')).toBe(0.5);
    });

    it('keeps an immunity as zero instead of falling back to neutral', () => {
      expect(effectivenessOf(chart, 'electric', 'ground')).toBe(0);
    });

    it('treats a pair the chart does not list as a neutral hit', () => {
      expect(effectivenessOf(chart, 'fire', 'normal')).toBe(1);
      expect(effectivenessOf(chart, 'dragon', 'fire')).toBe(1);
      expect(effectivenessOf(new Map(), 'fire', 'grass')).toBe(1);
    });
  });

  describe('bucketOf', () => {
    it('puts each multiplier in its bucket', () => {
      expect(bucketOf(0)).toBe('immune');
      expect(bucketOf(0.25)).toBe('resist');
      expect(bucketOf(0.5)).toBe('resist');
      expect(bucketOf(1)).toBe('neutral');
      expect(bucketOf(2)).toBe('super');
      expect(bucketOf(4)).toBe('super');
    });
  });

  describe('isDamagingMove', () => {
    it('counts physical and special moves as damaging', () => {
      expect(isDamagingMove(move('Earthquake', 'ground', 'PHYSICAL'))).toBe(true);
      expect(isDamagingMove(move('Surf', 'water', 'SPECIAL'))).toBe(true);
    });

    it('does not count status moves, whatever the casing of the category', () => {
      expect(isDamagingMove(move('Thunder Wave', 'electric', 'STATUS'))).toBe(false);
      expect(isDamagingMove(move('Toxic', 'poison', 'status' as unknown as MoveCategory))).toBe(
        false,
      );
    });
  });

  describe('getUniqueMoveTypes', () => {
    it('lists each damaging move type once, lower-cased and sorted', () => {
      const team = [
        member('fire', null, [
          move('Flamethrower', 'Fire', 'SPECIAL'),
          move('Surf', 'Water', 'SPECIAL'),
        ]),
        member('water', null, [
          move('Scald', 'water', 'SPECIAL'),
          move('Earthquake', 'GROUND', 'PHYSICAL'),
        ]),
      ];

      expect(getUniqueMoveTypes(team)).toEqual(['fire', 'ground', 'water']);
    });

    it('skips empty team slots, empty move slots and status moves', () => {
      const team = [
        null,
        member('electric', null, [
          null,
          move('Thunder Wave', 'electric', 'STATUS'),
          move('Volt Switch', 'electric', 'SPECIAL'),
          null,
        ]),
        member('fire', null, [move('Will-O-Wisp', 'fire', 'STATUS')]),
      ];

      expect(getUniqueMoveTypes(team)).toEqual(['electric']);
    });

    it('is empty for a team without damaging moves', () => {
      expect(getUniqueMoveTypes([])).toEqual([]);
      expect(getUniqueMoveTypes([null, member('normal', null, [null])])).toEqual([]);
    });
  });

  describe('buildBestOffensiveMultiplier', () => {
    it('keeps, for each defending type, the best multiplier any damaging move reaches', () => {
      const team = [
        member('fire', null, [
          move('Flamethrower', 'fire', 'SPECIAL'),
          move('Thunder Wave', 'electric', 'STATUS'),
          null,
        ]),
        null,
        member('water', 'ground', [
          move('Earthquake', 'ground', 'PHYSICAL'),
          move('Surf', 'water', 'SPECIAL'),
        ]),
      ];

      const best = buildBestOffensiveMultiplier(team, chart, allTypes);

      expect(Object.fromEntries(best)).toEqual({
        normal: 1,
        fire: 2,
        // Thunder Wave would hit water for 2, but a status move adds no coverage.
        water: 1,
        grass: 2,
        electric: 2,
        ground: 2,
        steel: 2,
        ghost: 1,
      });
    });

    it('reports an immunity when every damaging move is blocked', () => {
      const team = [member('normal', null, [move('Body Slam', 'normal', 'PHYSICAL')])];

      const best = buildBestOffensiveMultiplier(team, chart, allTypes);

      expect(best.get('ghost')).toBe(0);
      expect(best.get('steel')).toBe(0.5);
      expect(best.get('fire')).toBe(1);
    });

    it('lets a second move type cover the first one’s immunity', () => {
      const team = [
        member('normal', null, [
          move('Body Slam', 'normal', 'PHYSICAL'),
          move('Shadow Ball', 'ghost', 'SPECIAL'),
        ]),
      ];

      const best = buildBestOffensiveMultiplier(team, chart, allTypes);

      expect(best.get('ghost')).toBe(2);
      expect(best.get('normal')).toBe(1);
    });

    it('has an entry for every type, keyed in lower case', () => {
      const team = [member('fire', null, [move('Flamethrower', 'fire', 'SPECIAL')])];

      const best = buildBestOffensiveMultiplier(team, chart, allTypes);

      expect([...best.keys()]).toEqual(typeNames.map((name) => name.toLowerCase()));
    });
  });

  describe('buildDefensiveCoverage', () => {
    const swampert = member('Water', 'Ground');
    const ferrothorn = member('Grass', 'Steel');

    it('multiplies both types of a dual-typed member', () => {
      const coverage = buildDefensiveCoverage([swampert, ferrothorn], chart, allTypes);

      // Grass: 2 x 2 on Swampert, 0.5 x 0.5 on Ferrothorn.
      expect(coverage.get('grass')).toEqual({ super: 1, neutral: 0, resist: 1, immune: 0 });
      // Fire: 0.5 x 1 on Swampert, 2 x 2 on Ferrothorn.
      expect(coverage.get('fire')).toEqual({ super: 1, neutral: 0, resist: 1, immune: 0 });
      // Ground: 1 x 1 on Swampert, 0.5 x 2 on Ferrothorn.
      expect(coverage.get('ground')).toEqual({ super: 0, neutral: 2, resist: 0, immune: 0 });
    });

    it('lets one type’s immunity cancel the other type’s weakness', () => {
      const coverage = buildDefensiveCoverage([swampert, ferrothorn], chart, allTypes);

      // Electric: 2 x 0 on Swampert, 0.5 x 1 on Ferrothorn.
      expect(coverage.get('electric')).toEqual({ super: 0, neutral: 0, resist: 1, immune: 1 });
    });

    it('counts a single-typed member by its one type', () => {
      const coverage = buildDefensiveCoverage([member('ghost', null)], chart, allTypes);

      expect(coverage.get('normal')).toEqual({ super: 0, neutral: 0, resist: 0, immune: 1 });
      expect(coverage.get('ghost')).toEqual({ super: 1, neutral: 0, resist: 0, immune: 0 });
      expect(coverage.get('fire')).toEqual({ super: 0, neutral: 1, resist: 0, immune: 0 });
    });

    it('counts each filled slot exactly once per attacking type', () => {
      const team = [swampert, null, ferrothorn, member('fire', null), null, null];

      const coverage = buildDefensiveCoverage(team, chart, allTypes);

      expect([...coverage.keys()]).toEqual(typeNames.map((name) => name.toLowerCase()));
      for (const counts of coverage.values()) {
        expect(counts.super + counts.neutral + counts.resist + counts.immune).toBe(3);
      }
    });

    it('starts every type at zero for an empty team', () => {
      const coverage = buildDefensiveCoverage([null, null], chart, allTypes);

      expect(coverage.size).toBe(allTypes.length);
      for (const counts of coverage.values()) {
        expect(counts).toEqual({ super: 0, neutral: 0, resist: 0, immune: 0 });
      }
    });
  });
});
