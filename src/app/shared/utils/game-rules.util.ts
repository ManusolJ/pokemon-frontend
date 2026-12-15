import { GAME_RULES, GameRules } from '@shared/constants/game-rules.constants';
import { LEVEL_MAX, STATS } from '@shared/constants/stat.constants';
import { natureEffect } from '@shared/utils/nature.util';
import { calcHp, calcStat } from '@shared/utils/stats.util';

import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { StatKey } from '@shared/interfaces/team-builder/stats/stat-key.interface';
import { StatName } from '@shared/interfaces/pokemon/nature/stat-name.interface';
import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

/** HP is absent: no nature changes it. */
const NATURE_STAT_TO_KEY: Readonly<Partial<Record<StatName, StatKey>>> = {
  ATTACK: 'attack',
  DEFENSE: 'defense',
  SPECIAL_ATTACK: 'specialAttack',
  SPECIAL_DEFENSE: 'specialDefense',
  SPEED: 'speed',
};

/** Shedinja's base HP; the games fix its HP at 1 whatever the spread. */
const SHEDINJA_BASE_HP = 1;

/** The rules a team follows: its format's game, or Scarlet/Violet's for a Free build. */
export function rulesFor(game: Game | null): GameRules {
  return GAME_RULES[game ?? 'SV'];
}

/** 1.1, 0.9 or 1 for the stat, from the member's nature. */
export function natureModifier(member: Pick<TeamMember, 'nature'>, key: StatKey): number {
  const effect = natureEffect(member.nature);
  if (effect === null) {
    return 1;
  }
  if (NATURE_STAT_TO_KEY[effect.up] === key) {
    return 1.1;
  }
  return NATURE_STAT_TO_KEY[effect.down] === key ? 0.9 : 1;
}

/**
 * The member's stats under the game's rules. Scarlet/Violet uses the main-series formula with
 * EVs and IVs; Champions works at level 50 with Stat Points and IVs of 31, which comes down to
 * HP = base + SP + 75 and every other stat = (base + SP + 20) × nature.
 */
export function memberStats(member: TeamMember, rules: GameRules): StatSpread {
  const stats = {} as StatSpread;
  for (const { key } of STATS) {
    const base = member.baseStats[key];
    const invest = member.evs[key];
    const nature = natureModifier(member, key);

    if (rules.game !== 'CHAMPIONS') {
      stats[key] =
        key === 'hp'
          ? calcHp(base, member.ivs[key], invest, member.level)
          : calcStat(base, member.ivs[key], invest, member.level, nature);
    } else if (key === 'hp') {
      stats[key] = base === SHEDINJA_BASE_HP ? 1 : base + invest + 75;
    } else {
      stats[key] = Math.floor((base + invest + 20) * nature);
    }
  }
  return stats;
}

/** Scarlet/Violet EVs as Champions Stat Points: 4 EVs make 1 point, every 8 more another. */
export function evsToStatPoints(evs: StatSpread): StatSpread {
  const { perStat } = GAME_RULES.CHAMPIONS.training;
  return mapSpread(evs, (ev) => (ev <= 0 ? 0 : Math.min(perStat, Math.floor((ev + 4) / 8))));
}

/**
 * Champions Stat Points as Scarlet/Violet EVs, the reverse of {@link evsToStatPoints}. A full
 * spread can come to a few EVs over 510; those come off the smallest investments first.
 */
export function statPointsToEvs(points: StatSpread): StatSpread {
  const { perStat, total } = GAME_RULES.SV.training;
  const evs = mapSpread(points, (sp) => (sp <= 0 ? 0 : Math.min(perStat, sp * 8 - 4)));

  let excess = STATS.reduce((sum, { key }) => sum + evs[key], 0) - total;
  const smallestFirst = STATS.map(({ key }) => key)
    .filter((key) => evs[key] > 0)
    .sort((a, b) => evs[a] - evs[b]);
  for (const key of smallestFirst) {
    if (excess <= 0) {
      break;
    }
    const cut = Math.min(evs[key], excess);
    evs[key] -= cut;
    excess -= cut;
  }
  return evs;
}

/** The member rebuilt for another game: training converted, level, IVs and Tera fitted to it. */
export function convertMember(member: TeamMember, from: Game, to: Game): TeamMember {
  if (from === to) {
    return member;
  }
  const rules = GAME_RULES[to];
  return {
    ...member,
    evs: to === 'CHAMPIONS' ? evsToStatPoints(member.evs) : statPointsToEvs(member.evs),
    level: rules.fixedLevel ?? member.level,
    ivs: rules.fixedIv === null ? member.ivs : mapSpread(member.ivs, () => rules.fixedIv!),
    teraType: rules.tera ? member.teraType : null,
  };
}

/** What switching the team from one game to another changes, one plain sentence per change. */
export function describeGameChange(
  members: ReadonlyArray<TeamMember | null>,
  from: Game,
  to: Game,
): readonly string[] {
  const team = members.filter((member): member is TeamMember => member !== null);
  if (from === to || team.length === 0) {
    return [];
  }
  const target = GAME_RULES[to];
  const source = GAME_RULES[from];
  const changes: string[] = [];

  if (team.some((member) => STATS.some(({ key }) => member.evs[key] > 0))) {
    changes.push(
      to === 'CHAMPIONS'
        ? `${source.training.label} become ${target.training.label} (252 → 32, 4 → 1).`
        : `${source.training.label} become ${target.training.label} (32 → 252, 1 → 4).`,
    );
  }
  if (!target.tera && team.some((member) => member.teraType !== null)) {
    changes.push('Tera types are removed: Champions has no Terastallization.');
  }
  if (target.fixedLevel !== null && team.some((member) => member.level !== target.fixedLevel)) {
    changes.push(`Every Pokémon's level becomes ${target.fixedLevel}.`);
  }
  const fixedIv = target.fixedIv;
  if (
    fixedIv !== null &&
    team.some((member) => STATS.some(({ key }) => member.ivs[key] !== fixedIv))
  ) {
    changes.push(`Every IV becomes ${fixedIv}: Champions has no IVs to set.`);
  }
  return changes;
}

/** The level a new member starts at under the rules. */
export function startingLevel(rules: GameRules): number {
  return rules.fixedLevel ?? LEVEL_MAX;
}

function mapSpread(spread: StatSpread, fn: (value: number) => number): StatSpread {
  const out = {} as StatSpread;
  for (const { key } of STATS) {
    out[key] = fn(spread[key]);
  }
  return out;
}
