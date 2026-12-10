import {
  IMMUNE_MULTIPLIER,
  RESISTED_MULTIPLIER,
  DOUBLE_WEAK_MULTIPLIER,
  SUPER_EFFECTIVE_MULTIPLIER,
  DOUBLE_RESISTED_MULTIPLIER,
} from '@shared/constants/effectiveness.constants';

import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { EffectivenessChart } from '@shared/interfaces/team-builder/analysis/effectiveness-chart.interface';

import { TypeBadge } from '@shared/components/type-badge/type-badge';

import { effectivenessOf } from '@shared/utils/analysis.util';

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type LedgerTone = 'weak' | 'resist' | 'immune';

interface LedgerRow {
  readonly label: string;
  readonly tone: LedgerTone;
  readonly types: readonly TypeRead[];
}

const LEDGER_ROWS: ReadonlyArray<{ multiplier: number; label: string; tone: LedgerTone }> = [
  { multiplier: DOUBLE_WEAK_MULTIPLIER, label: '×4', tone: 'weak' },
  { multiplier: SUPER_EFFECTIVE_MULTIPLIER, label: '×2', tone: 'weak' },
  { multiplier: RESISTED_MULTIPLIER, label: '×½', tone: 'resist' },
  { multiplier: DOUBLE_RESISTED_MULTIPLIER, label: '×¼', tone: 'resist' },
  { multiplier: IMMUNE_MULTIPLIER, label: '×0', tone: 'immune' },
];

@Component({
  imports: [TypeBadge],
  selector: 'app-matchup-ledger',
  styleUrl: './matchup-ledger.css',
  templateUrl: './matchup-ledger.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchupLedger {
  readonly member = input.required<TeamMember>();
  readonly chart = input.required<EffectivenessChart | null>();
  readonly types = input.required<readonly TypeRead[]>();
  readonly error = input(false);

  protected readonly rows = computed<readonly LedgerRow[]>(() => {
    const chart = this.chart();
    if (!chart) {
      return [];
    }

    const member = this.member();
    const defenders = [member.primaryType.name, member.secondaryType?.name].filter(
      (name): name is string => !!name,
    );

    const byMultiplier = new Map<number, TypeRead[]>();
    for (const attacker of this.types()) {
      const multiplier = defenders.reduce(
        (product, defender) => product * effectivenessOf(chart, attacker.name, defender),
        1,
      );
      byMultiplier.set(multiplier, [...(byMultiplier.get(multiplier) ?? []), attacker]);
    }

    return LEDGER_ROWS.map((row) => ({
      label: row.label,
      tone: row.tone,
      types: byMultiplier.get(row.multiplier) ?? [],
    })).filter((row) => row.types.length > 0);
  });
}
