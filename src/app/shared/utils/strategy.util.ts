import { STATS } from '@shared/constants/stat.constants';
import { displayName } from '@shared/utils/display-name.util';

import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { BucketCounts } from '@shared/interfaces/team-builder/analysis/bucket-counts.interface';

/** An attacking type that hits several members super-effectively and that few of them take well. */
export interface WeakSpot {
  readonly type: TypeRead;
  readonly weak: number;
  /** Members that resist the type or are immune to it. */
  readonly covered: number;
}

/** How the write-up should call a member: its nickname with the species, or just the species. */
export function memberLabel(member: TeamMember): string {
  const species = displayName(member.name);
  return member.nickname ? `${member.nickname} (${species})` : species;
}

/** `252 HP / 4 Def / 252 Spe`, or an empty string when no EVs are spent. */
export function spreadSummary(evs: StatSpread): string {
  return STATS.filter(({ key }) => evs[key] > 0)
    .map(({ key, short }) => `${evs[key]} ${short}`)
    .join(' / ');
}

export function memberMoves(member: TeamMember): readonly MoveRead[] {
  return member.moves.filter((move): move is MoveRead => move !== null);
}

/** The member's set as a short Markdown paragraph, for quoting in the strategy. */
export function memberSetMarkdown(member: TeamMember): string {
  const head = member.item
    ? `**${memberLabel(member)}** @ ${displayName(member.item.name)}`
    : `**${memberLabel(member)}**`;

  const traits = [
    member.ability && displayName(member.ability.name),
    member.nature && `${displayName(member.nature.name)} Nature`,
    member.teraType && `Tera ${displayName(member.teraType.name)}`,
  ].filter(Boolean);

  const lines = [
    traits.join(' · '),
    spreadSummary(member.evs),
    memberMoves(member)
      .map((move) => displayName(move.name))
      .join(' / '),
  ].filter((line) => line !== '');

  return [head, ...lines.map((line) => `- ${line}`)].join('\n');
}

/**
 * Types that hit at least two members super-effectively and more members than take them well,
 * worst first.
 */
export function weakSpots(
  coverage: ReadonlyMap<string, BucketCounts>,
  types: readonly TypeRead[],
  limit = 4,
): readonly WeakSpot[] {
  return types
    .map((type) => {
      const counts = coverage.get(type.name.toLowerCase());
      return {
        type,
        weak: counts?.super ?? 0,
        covered: (counts?.resist ?? 0) + (counts?.immune ?? 0),
      };
    })
    .filter((spot) => spot.weak >= 2 && spot.weak > spot.covered)
    .sort((a, b) => b.weak - b.covered - (a.weak - a.covered) || b.weak - a.weak)
    .slice(0, limit);
}
