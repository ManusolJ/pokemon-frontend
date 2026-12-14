import { weakSpots, WeakSpot } from '@shared/utils/strategy.util';
import { buildDefensiveCoverage } from '@shared/utils/analysis.util';

import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { EffectivenessChart } from '@shared/interfaces/team-builder/analysis/effectiveness-chart.interface';

import { TypeEffectivenessService } from '@core/services/type-effectiveness.service';

import { TypeBadge } from '@shared/components/type-badge/type-badge';

import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  input,
  inject,
  signal,
  computed,
  Component,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';

/** The attacking types the team struggles with, as prompts for the threats section. */
@Component({
  imports: [TypeBadge, RouterLink],
  selector: 'app-strategy-weak-spots',
  styleUrl: './strategy-weak-spots.css',
  templateUrl: './strategy-weak-spots.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StrategyWeakSpots {
  readonly members = input.required<ReadonlyArray<TeamMember | null>>();

  private readonly chart = signal<EffectivenessChart | null>(null);
  private readonly types = signal<readonly TypeRead[]>([]);

  protected readonly failed = signal(false);
  protected readonly loading = computed(() => this.chart() === null && !this.failed());
  protected readonly memberCount = computed(() => this.members().filter((m) => m !== null).length);

  protected readonly spots = computed<readonly WeakSpot[]>(() => {
    const chart = this.chart();
    if (!chart) {
      return [];
    }
    return weakSpots(buildDefensiveCoverage(this.members(), chart, this.types()), this.types());
  });

  constructor() {
    inject(TypeEffectivenessService)
      .loadChart()
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe({
        next: ({ chart, types }) => {
          this.types.set(types);
          this.chart.set(chart);
        },
        error: () => this.failed.set(true),
      });
  }
}
