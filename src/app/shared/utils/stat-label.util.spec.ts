import { statLabel } from './stat-label.util';

/** Stat names arrive in several spellings; each known stat must get its one canonical label. */
describe('statLabel', () => {
  it('labels the known stats', () => {
    expect(statLabel('hp')).toBe('HP');
    expect(statLabel('attack')).toBe('Attack');
    expect(statLabel('defense')).toBe('Defense');
    expect(statLabel('specialAttack')).toBe('Sp. Attack');
    expect(statLabel('specialDefense')).toBe('Sp. Defense');
    expect(statLabel('speed')).toBe('Speed');
  });

  it('recognises a known stat whatever its casing or separators', () => {
    expect(statLabel('special-attack')).toBe('Sp. Attack');
    expect(statLabel('SPECIAL_DEFENSE')).toBe('Sp. Defense');
    expect(statLabel('Special Attack')).toBe('Sp. Attack');
    expect(statLabel('HP')).toBe('HP');
  });

  it('title-cases an unknown stat word by word', () => {
    expect(statLabel('accuracy')).toBe('Accuracy');
    expect(statLabel('EVASION_RATE')).toBe('Evasion Rate');
    expect(statLabel('critical-hit chance')).toBe('Critical Hit Chance');
  });
});
