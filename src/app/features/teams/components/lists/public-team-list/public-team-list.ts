import { urlPage } from '@shared/utils/url-page.util';

import { TeamSortOption } from '@shared/interfaces/ui/team/team-sort-option.interface';
import { TeamLikeToggleEvent } from '@shared/interfaces/ui/team/team-like-toggle-event.interface';

import { AuthService } from '@core/services/auth.service';
import { TeamService } from '@core/services/team.service';
import { TeamLikeService } from '@core/services/team-like.service';
import { FormatService } from '@core/services/format.service';

import { ListShell } from '@shared/components/list-shell/list-shell';

import { toggleTeamLike } from '@shared/utils/team.util';

import { debouncedText } from '@shared/utils/debounced-text.util';
import { keepWhileLoading } from '@shared/utils/keep-while-loading.util';

import { TeamCard } from '@features/teams/components/team-card/team-card';

import { catchError, map, of, tap } from 'rxjs';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';

const PAGE_SIZE = 6;
const DEFAULT_SORT_ID = 'likes-desc';

type PublicSortField = 'likeCount' | 'createdAt' | 'name';

const SORT_OPTIONS: ReadonlyArray<TeamSortOption<PublicSortField>> = [
  { id: 'likes-desc', label: 'Most liked', field: 'likeCount', direction: 'DESC' },
  { id: 'likes-asc', label: 'Least liked', field: 'likeCount', direction: 'ASC' },
  { id: 'recent', label: 'Recent', field: 'createdAt', direction: 'DESC' },
  { id: 'oldest', label: 'Oldest', field: 'createdAt', direction: 'ASC' },
  { id: 'name-asc', label: 'Name', field: 'name', direction: 'ASC' },
];

@Component({
  imports: [ListShell, TeamCard],
  selector: 'app-public-team-list',
  styleUrl: './public-team-list.css',
  templateUrl: './public-team-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicTeamList {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly teamService = inject(TeamService);
  private readonly likeService = inject(TeamLikeService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly sorts = SORT_OPTIONS;

  protected readonly total = signal(0);
  private readonly pager = urlPage();
  protected readonly page = this.pager.page;
  private readonly searchText = debouncedText(() => this.pager.set(0));
  protected readonly query = this.searchText.live;
  private readonly debouncedQuery = this.searchText.settled;
  private readonly pendingLikeIds = signal<ReadonlySet<number>>(new Set());

  protected readonly likeDisabled = computed(() => !this.authService.isAuthenticated());

  protected readonly sortId = signal<string>(DEFAULT_SORT_ID);
  protected readonly formatId = signal<number | null>(null);

  private readonly formats = toSignal(
    inject(FormatService)
      .getAllFormats()
      .pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  protected readonly currentFormats = computed(() =>
    this.formats().filter((format) => format.status !== 'OUTDATED'),
  );
  protected readonly outdatedFormats = computed(() =>
    this.formats().filter((format) => format.status === 'OUTDATED'),
  );
  protected readonly currentSort = computed<TeamSortOption<PublicSortField>>(
    () => this.sorts.find((option) => option.id === this.sortId()) ?? this.sorts[0],
  );

  protected readonly totalPages = computed(() => Math.ceil(this.total() / PAGE_SIZE));

  private readonly teamResource = rxResource({
    params: () => ({
      page: this.page(),
      query: this.debouncedQuery(),
      sort: this.currentSort(),
      formatId: this.formatId(),
    }),
    stream: ({ params }) => {
      return this.teamService
        .getPublicTeamPageWithFilter(
          { isPublic: true, name: params.query, formatId: params.formatId ?? undefined },
          {
            page: params.page,
            size: PAGE_SIZE,
            direction: params.sort.direction,
            sort: params.sort.field,
          },
        )
        .pipe(
          tap((response) => this.total.set(response.page.totalElements)),
          map((response) => response.content),
        );
    },
    defaultValue: [],
  });

  protected readonly teams = this.teamResource.value;
  protected readonly shownTeams = keepWhileLoading(this.teamResource);
  protected readonly loading = computed<boolean>(() => this.teamResource.isLoading());

  protected onSearch(value: string): void {
    this.searchText.set(value);
  }

  protected setFormat(value: string): void {
    this.formatId.set(value === '' ? null : Number(value));
    this.pager.set(0);
  }

  protected setSort(id: string): void {
    if (this.sortId() === id) {
      return;
    }
    this.sortId.set(id);
    this.pager.set(0);
  }

  protected isLikePending(id: number): boolean {
    return this.pendingLikeIds().has(id);
  }

  protected onLikeToggle(event: TeamLikeToggleEvent): void {
    if (this.isLikePending(event.id)) {
      return;
    }
    const previous = this.teams();
    const next = previous.map((team) =>
      team.id === event.id ? toggleTeamLike(team, event.liked) : team,
    );
    this.teams.set(next);
    this.markLikePending(event.id, true);

    this.likeService
      .toggleLike(event.id, event.liked)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.markLikePending(event.id, false),
        error: () => {
          this.teams.set(previous);
          this.markLikePending(event.id, false);
        },
      });
  }

  private markLikePending(id: number, pending: boolean): void {
    this.pendingLikeIds.update((set) => {
      const next = new Set(set);
      if (pending) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }
}
