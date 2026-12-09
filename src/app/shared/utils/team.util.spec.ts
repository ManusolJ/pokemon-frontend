import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { TeamRead } from '@shared/interfaces/pokemon/team/team-read.interface';
import { TeamSummary } from '@shared/interfaces/pokemon/team/team-summary.interface';
import { TeamPokemonRead } from '@shared/interfaces/pokemon/team/team-pokemon-read.interface';
import { TYPE_COLORS } from '@shared/constants/type-colors.constants';

import {
  NEUTRAL_ACCENT,
  teamRosterAccent,
  teamSlotsFilled,
  teamTypeSpread,
  toggleTeamLike,
} from './team.util';

/**
 * Team cards and rosters read their slot count, accent colour and type chips from these helpers,
 * and the like button applies its optimistic update through toggleTeamLike.
 */
describe('team.util', () => {
  const fire: TypeRead = { id: 10, name: 'fire' };
  const flying: TypeRead = { id: 3, name: 'flying' };
  const water: TypeRead = { id: 11, name: 'water' };

  const member = (primaryType: TypeRead, secondaryType: TypeRead | null = null) =>
    ({ pokemon: { primaryType, secondaryType } }) as TeamPokemonRead;

  const roster = (...pokemon: TeamPokemonRead[]) =>
    ({ id: 1, likeCount: 0, likedByCurrentUser: false, pokemon }) as unknown as TeamRead;

  const summary = (pokemonSprites: string[]) =>
    ({ id: 1, likeCount: 0, likedByCurrentUser: false, pokemonSprites }) as unknown as TeamSummary;

  describe('teamSlotsFilled', () => {
    it('counts the members of a full team', () => {
      expect(teamSlotsFilled(roster(member(fire), member(water)))).toBe(2);
    });

    it('counts the sprites of a team summary', () => {
      expect(teamSlotsFilled(summary(['/a.png', '/b.png', '/c.png']))).toBe(3);
    });

    it('reports zero for an empty team', () => {
      expect(teamSlotsFilled(roster())).toBe(0);
      expect(teamSlotsFilled(summary([]))).toBe(0);
    });
  });

  describe('teamRosterAccent', () => {
    it('takes the colour of the first member primary type', () => {
      expect(teamRosterAccent(roster(member(water, flying), member(fire)))).toBe(TYPE_COLORS.water);
    });

    it('falls back to the neutral accent for an empty team', () => {
      expect(teamRosterAccent(roster())).toBe(NEUTRAL_ACCENT);
    });
  });

  describe('teamTypeSpread', () => {
    it('lists each type once, in the order the members bring them', () => {
      const spread = teamTypeSpread(roster(member(fire, flying), member(water), member(flying)));

      expect(spread).toEqual([fire, flying, water]);
    });

    it('skips a missing secondary type', () => {
      expect(teamTypeSpread(roster(member(water, null)))).toEqual([water]);
    });

    it('is empty for an empty team', () => {
      expect(teamTypeSpread(roster())).toEqual([]);
    });
  });

  describe('toggleTeamLike', () => {
    it('adds one like and sets the flag when liking', () => {
      const team = { id: 7, likeCount: 4, likedByCurrentUser: false };

      expect(toggleTeamLike(team, true)).toEqual({ id: 7, likeCount: 5, likedByCurrentUser: true });
    });

    it('removes one like and clears the flag when unliking', () => {
      const team = { id: 7, likeCount: 5, likedByCurrentUser: true };

      expect(toggleTeamLike(team, false)).toEqual({
        id: 7,
        likeCount: 4,
        likedByCurrentUser: false,
      });
    });

    it('returns a new object and leaves the original untouched', () => {
      const team = { id: 7, likeCount: 4, likedByCurrentUser: false };

      const toggled = toggleTeamLike(team, true);

      expect(toggled).not.toBe(team);
      expect(team).toEqual({ id: 7, likeCount: 4, likedByCurrentUser: false });
    });
  });
});
