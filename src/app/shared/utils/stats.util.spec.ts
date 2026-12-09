import { calcHp, calcStat, emptyEvs, maxIvs } from './stats.util';

/**
 * The stat panel shows the numbers a player sees in game, so these formulas have to match the
 * main-series ones exactly, flooring at every step where the games floor.
 */
describe('stats util', () => {
  describe('emptyEvs', () => {
    it('starts every stat at zero', () => {
      expect(emptyEvs()).toEqual({
        hp: 0,
        attack: 0,
        defense: 0,
        specialAttack: 0,
        specialDefense: 0,
        speed: 0,
      });
    });

    it('hands out a new object each time, so editing one spread leaves the next untouched', () => {
      const first = emptyEvs();
      first.attack = 252;

      const second = emptyEvs();

      expect(second).not.toBe(first);
      expect(second.attack).toBe(0);
    });
  });

  describe('maxIvs', () => {
    it('sets every stat to 31', () => {
      expect(maxIvs()).toEqual({
        hp: 31,
        attack: 31,
        defense: 31,
        specialAttack: 31,
        specialDefense: 31,
        speed: 31,
      });
    });

    it('hands out a new object each time, so editing one spread leaves the next untouched', () => {
      const first = maxIvs();
      first.speed = 0;

      const second = maxIvs();

      expect(second).not.toBe(first);
      expect(second.speed).toBe(31);
    });
  });

  describe('calcHp', () => {
    it('keeps Shedinja (base HP 1) at 1 HP whatever the spread, as the games do', () => {
      expect(calcHp(1, 31, 252, 100)).toBe(1);
      expect(calcHp(1, 0, 0, 50)).toBe(1);
    });

    it('gives a fully invested level 100 Garchomp 420 HP', () => {
      expect(calcHp(108, 31, 252, 100)).toBe(420);
    });

    it('gives an uninvested level 100 Garchomp 326 HP', () => {
      expect(calcHp(108, 0, 0, 100)).toBe(326);
    });

    it('gives a fully invested level 50 Garchomp 215 HP', () => {
      expect(calcHp(108, 31, 252, 50)).toBe(215);
    });

    it('counts one point per four EVs and ignores the remainder', () => {
      expect(calcHp(108, 0, 3, 100)).toBe(calcHp(108, 0, 0, 100));
      expect(calcHp(108, 0, 4, 100)).toBe(327);
      expect(calcHp(108, 0, 7, 100)).toBe(327);
      expect(calcHp(108, 31, 255, 100)).toBe(calcHp(108, 31, 252, 100));
    });

    it('floors the level scaling before adding the flat bonus', () => {
      // (2 * 102 + 31) * 50 / 100 = 117.5, floored to 117, then + 50 + 10.
      expect(calcHp(102, 31, 0, 50)).toBe(177);
    });
  });

  describe('calcStat', () => {
    it('gives a fully invested neutral-nature Garchomp 359 Attack at level 100', () => {
      expect(calcStat(130, 31, 252, 100, 1)).toBe(359);
    });

    it('raises the stat by 10% for a boosting nature, rounding down', () => {
      expect(calcStat(130, 31, 252, 100, 1.1)).toBe(394);
      expect(calcStat(102, 31, 252, 100, 1.1)).toBe(333);
    });

    it('lowers the stat by 10% for a hindering nature, rounding down', () => {
      expect(calcStat(130, 31, 252, 100, 0.9)).toBe(323);
      expect(calcStat(102, 31, 252, 100, 0.9)).toBe(272);
    });

    it('gives a fully invested Jolly Garchomp 169 Speed at level 50', () => {
      expect(calcStat(102, 31, 252, 50, 1.1)).toBe(169);
    });

    it('counts one point per four EVs and ignores the remainder', () => {
      expect(calcStat(130, 0, 3, 100, 1)).toBe(calcStat(130, 0, 0, 100, 1));
      expect(calcStat(130, 0, 4, 100, 1)).toBe(calcStat(130, 0, 0, 100, 1) + 1);
      expect(calcStat(130, 31, 255, 100, 1)).toBe(calcStat(130, 31, 252, 100, 1));
    });

    it('floors the level scaling before adding 5 and applying the nature', () => {
      // (2 * 102 + 31) * 50 / 100 = 117.5 -> 117, + 5 = 122, * 0.9 = 109.8 -> 109.
      // Without the inner floor it would be 122.5 * 0.9 = 110.25 -> 110.
      expect(calcStat(102, 31, 0, 50, 0.9)).toBe(109);
    });
  });
});
