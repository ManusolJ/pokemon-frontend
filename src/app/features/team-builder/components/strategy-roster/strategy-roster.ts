import { spriteUrl } from '@shared/utils/sprite-url.util';
import { getTypeColor } from '@shared/utils/get-type-color.util';
import {
  memberLabel,
  memberMoves,
  memberSetMarkdown,
  spreadSummary,
} from '@shared/utils/strategy.util';

import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

import { TypeBadge } from '@shared/components/type-badge/type-badge';
import { NameNormalizerPipe } from '@shared/pipes/name-normalizer.pipe';

import { RouterLink } from '@angular/router';

import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/** Text for the strategy editor to put at the cursor. */
export interface StrategySnippet {
  readonly text: string;
  readonly block: boolean;
}

interface RosterRow {
  readonly member: TeamMember;
  readonly label: string;
  readonly sprite: string;
  readonly accent: string;
  readonly spread: string;
  readonly moves: readonly string[];
}

/** The team at a glance beside the strategy editor, with shortcuts to quote it. */
@Component({
  imports: [TypeBadge, NameNormalizerPipe, RouterLink],
  selector: 'app-strategy-roster',
  styleUrl: './strategy-roster.css',
  templateUrl: './strategy-roster.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StrategyRoster {
  readonly members = input.required<ReadonlyArray<TeamMember | null>>();

  readonly insert = output<StrategySnippet>();

  protected readonly rows = computed<readonly RosterRow[]>(() =>
    this.members()
      .filter((member): member is TeamMember => member !== null)
      .map((member) => ({
        member,
        label: memberLabel(member),
        sprite: spriteUrl(
          member.shiny ? (member.spriteShiny ?? member.spriteDefault) : member.spriteDefault,
        ),
        accent: getTypeColor(member.primaryType.name),
        spread: spreadSummary(member.evs),
        moves: memberMoves(member).map((move) => move.name),
      })),
  );

  protected insertName(row: RosterRow): void {
    this.insert.emit({ text: `**${row.label}**`, block: false });
  }

  protected insertSet(row: RosterRow): void {
    this.insert.emit({ text: memberSetMarkdown(row.member), block: true });
  }
}
