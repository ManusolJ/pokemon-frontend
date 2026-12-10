import { SUPER_EFFECTIVE_THRESHOLD } from '@shared/constants/effectiveness.constants';

import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { EffectivenessChart } from '@shared/interfaces/team-builder/analysis/effectiveness-chart.interface';

import { TypeBadge } from '@shared/components/type-badge/type-badge';

import {
  getUniqueMoveTypes,
  buildDefensiveCoverage,
  buildBestOffensiveMultiplier,
} from '@shared/utils/analysis.util';

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  imports: [TypeBadge],
  selector: 'app-team-coverage',
  styleUrl: './team-coverage.css',
  templateUrl: './team-coverage.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamCoverage {
  readonly members = input.required<ReadonlyArray<TeamMember | null>>();
  readonly chart = input.required<EffectivenessChart | null>();
  readonly types = input.required<readonly TypeRead[]>();
  readonly error = input(false);

  protected readonly hasTeam = computed(() => this.members().some((member) => member !== null));

  protected readonly hasDamagingMoves = computed(
    () => getUniqueMoveTypes(this.members()).length > 0,
  );

  private readonly defensive = computed(() => {
    const chart = this.chart();
    return chart ? buildDefensiveCoverage(this.members(), chart, this.types()) : new Map();
  });

  private readonly offensive = computed(() => {
    const chart = this.chart();
    return chart ? buildBestOffensiveMultiplier(this.members(), chart, this.types()) : new Map();
  });

  protected readonly mostExposed = computed(() =>
    this.types().filter((type) => {
      const counts = this.defensive().get(type.name.toLowerCase());
      return !!counts && counts.super > counts.resist + counts.immune;
    }),
  );

  protected readonly resistedCount = computed(
    () =>
      this.types().filter((type) => {
        const counts = this.defensive().get(type.name.toLowerCase());
        return !!counts && (counts.resist > 0 || counts.immune > 0);
      }).length,
  );

  private readonly hitsHard = computed(() =>
    this.types().map(
      (type) => (this.offensive().get(type.name.toLowerCase()) ?? 0) >= SUPER_EFFECTIVE_THRESHOLD,
    ),
  );

  protected readonly hitsHardCount = computed(() => this.hitsHard().filter(Boolean).length);

  protected readonly meter = computed(() =>
    [...this.hitsHard()].sort((a, b) => Number(b) - Number(a)),
  );

  protected readonly noAnswer = computed(() =>
    this.types().filter((_, index) => !this.hitsHard()[index]),
  );
}
