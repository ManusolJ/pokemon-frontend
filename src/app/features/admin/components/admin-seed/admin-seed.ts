import { AdminService } from '@core/services/admin.service';
import { ItemService } from '@core/services/item.service';
import { MoveService } from '@core/services/move.service';
import { TypeService } from '@core/services/type.service';
import { NatureService } from '@core/services/nature.service';
import { AbilityService } from '@core/services/ability.service';
import { SpeciesService } from '@core/services/species.service';

import { SeedLogRead } from '@shared/interfaces/pokemon/admin/seed-log-read.interface';
import { formatDateTime, formatRelativeDate } from '@shared/utils/format-date.util';
import { TYPE_COLORS } from '@shared/constants/type-colors.constants';
import { LoadingSpinner } from '@shared/components/loading-spinner/loading-spinner';
import { describeHttpError } from '@shared/utils/http-error.util';

import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  inject,
  signal,
  computed,
  Component,
  OnDestroy,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';

type TriggerStatus = 'idle' | 'arming' | 'ready' | 'running' | 'done' | 'error';

const COUNTDOWN_TOTAL_SECONDS = 5;
const COUNTDOWN_TICK_MS = 1000;

const SEED_STATUS_BADGE: Readonly<Record<string, string>> = {
  COMPLETED: 'badge badge-success',
  RUNNING: 'badge badge-warning',
  FAILED: 'badge badge-danger',
};

interface DataCount {
  readonly label: string;
  readonly icon: string;
  readonly path: string;
  readonly color: string;
  readonly count: number | null;
}

@Component({
  imports: [RouterLink, LoadingSpinner],
  selector: 'app-admin-seed',
  styleUrl: './admin-seed.css',
  templateUrl: './admin-seed.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSeed implements OnDestroy {
  private readonly destroyRef = inject(DestroyRef);
  private readonly adminService = inject(AdminService);
  private readonly itemService = inject(ItemService);
  private readonly moveService = inject(MoveService);
  private readonly typeService = inject(TypeService);
  private readonly natureService = inject(NatureService);
  private readonly abilityService = inject(AbilityService);
  private readonly speciesService = inject(SpeciesService);

  protected readonly countdown = signal(0);
  protected readonly status = signal<TriggerStatus>('idle');
  protected readonly seedLog = signal<SeedLogRead | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  private readonly countsResource = rxResource({
    stream: () =>
      forkJoin({
        species: orNull(this.speciesService.getSpeciesCountWithFilter({})),
        moves: orNull(this.moveService.getMoveCountWithFilter({})),
        abilities: orNull(this.abilityService.getAbilityCountWithFilter({})),
        items: orNull(this.itemService.getItemCountWithFilter({})),
        natures: orNull(this.natureService.getNatureCountWithFilter({})),
        types: orNull(this.typeService.getAllTypes().pipe(map((types) => types.length))),
      }),
  });

  protected readonly countsLoading = this.countsResource.isLoading;

  protected readonly counts = computed<readonly DataCount[]>(() => {
    const counts = this.countsResource.hasValue() ? this.countsResource.value() : null;
    return [
      {
        label: 'Pokémon',
        icon: 'pi-book',
        path: '/pokedex/pokemon',
        color: TYPE_COLORS.grass,
        count: counts?.species ?? null,
      },
      {
        label: 'Moves',
        icon: 'pi-bolt',
        path: '/pokedex/moves',
        color: TYPE_COLORS.fighting,
        count: counts?.moves ?? null,
      },
      {
        label: 'Abilities',
        icon: 'pi-sparkles',
        path: '/pokedex/abilities',
        color: TYPE_COLORS.psychic,
        count: counts?.abilities ?? null,
      },
      {
        label: 'Items',
        icon: 'pi-shopping-bag',
        path: '/pokedex/items',
        color: TYPE_COLORS.ground,
        count: counts?.items ?? null,
      },
      {
        label: 'Natures',
        icon: 'pi-heart',
        path: '/pokedex/natures',
        color: TYPE_COLORS.fairy,
        count: counts?.natures ?? null,
      },
      {
        label: 'Types',
        icon: 'pi-th-large',
        path: '/pokedex/type-chart',
        color: TYPE_COLORS.water,
        count: counts?.types ?? null,
      },
    ];
  });

  private readonly lastRunResource = rxResource({
    stream: () =>
      this.adminService
        .getSeedLogPageWithFilter({}, { page: 0, size: 1, sort: 'startedAt', direction: 'DESC' })
        .pipe(map((page) => page.content[0] ?? null)),
  });

  protected readonly lastRunLoading = this.lastRunResource.isLoading;
  protected readonly lastRunFailed = computed(() => this.lastRunResource.error() !== undefined);

  /** The run just started here is newer than anything the log query returned. */
  protected readonly lastRun = computed<SeedLogRead | null>(
    () => this.seedLog() ?? (this.lastRunResource.hasValue() ? this.lastRunResource.value() : null),
  );

  protected readonly buttonLabel = computed(() => {
    switch (this.status()) {
      case 'arming':
        return `Wait ${this.countdown()}s…`;
      case 'ready':
        return 'Start seed';
      case 'running':
        return 'Seeding…';
      case 'done':
        return 'Done';
      default:
        return 'I understand. Continue.';
    }
  });

  protected readonly buttonDisabled = computed(() => {
    const current = this.status();
    return current === 'arming' || current === 'running' || current === 'done';
  });

  private countdownTimer: ReturnType<typeof setInterval> | undefined;

  ngOnDestroy(): void {
    this.clearCountdownTimer();
  }

  protected onTriggerClick(): void {
    const current = this.status();
    if (current === 'idle' || current === 'error') {
      this.arm();
      return;
    }
    if (current === 'ready') {
      this.run();
    }
  }

  protected readonly formatDateTime = formatDateTime;
  protected readonly formatRelativeDate = formatRelativeDate;

  protected statusClass(status: string): string {
    return SEED_STATUS_BADGE[status] ?? 'badge';
  }

  protected statusLabel(status: string): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  protected duration(log: SeedLogRead): string | null {
    if (!log.completedAt) {
      return null;
    }
    const seconds = Math.max(
      0,
      Math.round((Date.parse(log.completedAt) - Date.parse(log.startedAt)) / 1000),
    );
    const minutes = Math.floor(seconds / 60);
    return minutes > 0 ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
  }

  private arm(): void {
    this.status.set('arming');
    this.countdown.set(COUNTDOWN_TOTAL_SECONDS);
    this.clearCountdownTimer();
    this.countdownTimer = setInterval(() => {
      const next = this.countdown() - 1;
      if (next <= 0) {
        this.clearCountdownTimer();
        this.countdown.set(0);
        this.status.set('ready');
        return;
      }
      this.countdown.set(next);
    }, COUNTDOWN_TICK_MS);
  }

  private run(): void {
    this.status.set('running');
    this.errorMessage.set(null);
    this.adminService
      .seed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (log) => {
          this.seedLog.set(log);
          this.status.set('done');
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            describeHttpError(error, 'Could not start the seed job. Please try again.'),
          );
          this.status.set('error');
        },
      });
  }

  private clearCountdownTimer(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = undefined;
    }
  }
}

/** One failed count should leave a gap in its tile, not blank the whole row. */
function orNull(source: Observable<number>): Observable<number | null> {
  return source.pipe(catchError(() => of(null)));
}
