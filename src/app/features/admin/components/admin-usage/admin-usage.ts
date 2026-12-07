import { AdminService } from '@core/services/admin.service';

import { displayName } from '@shared/utils/display-name.util';

import { DailyCounts } from '@shared/interfaces/pokemon/admin/usage-stats.interface';

import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

type DailyMetric = 'registrations' | 'teamsCreated' | 'likes';

interface DailyChart {
  readonly metric: DailyMetric;
  readonly title: string;
  readonly total: number;
  readonly bars: readonly { day: string; value: number; height: number; label: string }[];
}

const WINDOWS = [7, 30, 90] as const;

const DAILY_CHARTS: ReadonlyArray<{ metric: DailyMetric; title: string }> = [
  { metric: 'registrations', title: 'Registrations' },
  { metric: 'teamsCreated', title: 'Teams created' },
  { metric: 'likes', title: 'Likes' },
];

const DAY_FORMAT = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/**
 * Site usage counted by the API from its own tables. Page visits and traffic sources live in
 * Cloudflare Web Analytics; this page covers what only the app knows (accounts, teams, likes,
 * searches that found nothing).
 */
@Component({
  imports: [DecimalPipe],
  selector: 'app-admin-usage',
  styleUrl: './admin-usage.css',
  templateUrl: './admin-usage.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsage {
  private readonly adminService = inject(AdminService);

  protected readonly windows = WINDOWS;
  protected readonly days = signal<number>(30);

  private readonly statsResource = rxResource({
    params: () => ({ days: this.days() }),
    stream: ({ params }) => this.adminService.getUsageStats(params.days),
  });

  protected readonly stats = this.statsResource.value;
  protected readonly loading = this.statsResource.isLoading;
  protected readonly error = computed(() => !!this.statsResource.error());

  protected readonly charts = computed<readonly DailyChart[]>(() => {
    const daily = this.stats()?.daily ?? [];
    return DAILY_CHARTS.map(({ metric, title }) => toChart(daily, metric, title));
  });

  protected readonly displayName = displayName;

  protected formatDay(day: string): string {
    return DAY_FORMAT.format(new Date(`${day}T00:00:00Z`));
  }

  protected reload(): void {
    this.statsResource.reload();
  }
}

function toChart(daily: readonly DailyCounts[], metric: DailyMetric, title: string): DailyChart {
  const max = Math.max(1, ...daily.map((entry) => entry[metric]));
  return {
    metric,
    title,
    total: daily.reduce((sum, entry) => sum + entry[metric], 0),
    bars: daily.map((entry) => ({
      day: entry.day,
      value: entry[metric],
      height: (entry[metric] / max) * 100,
      label: `${DAY_FORMAT.format(new Date(`${entry.day}T00:00:00Z`))}: ${entry[metric]}`,
    })),
  };
}
