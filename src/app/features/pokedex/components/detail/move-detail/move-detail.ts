import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { MoveStatTile } from '@shared/interfaces/ui/move-detail/move-stat-tile.interface';
import { CategoryStyle } from '@shared/interfaces/ui/move-detail/category-style.interface';
import { MoveCategoryKey } from '@shared/interfaces/ui/move-detail/move-category-key.interface';

import { MoveService } from '@core/services/move.service';
import { GameDataService } from '@core/services/game-data.service';
import { championsDifferences } from '@shared/utils/game-changes.util';

import { TypeBadge } from '@shared/components/type-badge/type-badge';

import { NameNormalizerPipe } from '@shared/pipes/name-normalizer.pipe';

import { getTypeColor } from '@shared/utils/get-type-color.util';
import { isLegacyId } from '@shared/utils/legacy-id.util';
import { isMissingResource } from '@shared/utils/http-error.util';

import { SeoService } from '@core/seo/seo.service';
import { describeMove, MOVE_PAGE_PATH, moveTitle } from '@core/seo/seo-text';

import { catchError, map, of } from 'rxjs';

import { TitleCasePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { rxResource, toSignal } from '@angular/core/rxjs-interop';

import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';

const NO_VALUE = '—';
const DEFAULT_CATEGORY: MoveCategoryKey = 'status';

const CATEGORY_STYLES: Record<MoveCategoryKey, CategoryStyle> = {
  status: { color: 'var(--color-muted)', glyph: '◇' },
  special: { color: 'var(--color-info)', glyph: '◆' },
  physical: { color: 'var(--color-fx-negative)', glyph: '●' },
};

@Component({
  imports: [TypeBadge, RouterLink, NameNormalizerPipe, TitleCasePipe],
  selector: 'app-move-detail',
  styleUrl: './move-detail.css',
  templateUrl: './move-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoveDetail {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly moveService = inject(MoveService);
  private readonly seo = inject(SeoService);

  /** The move slug from the URL, or an old numeric id until it is redirected. */
  private readonly slug = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('name') ?? '')),
    { initialValue: '' },
  );

  private readonly moveResource = rxResource({
    params: () => this.slug() || undefined,
    stream: ({ params: slug }) =>
      isLegacyId(slug)
        ? this.moveService.getOneMove({ id: Number(slug) })
        : this.moveService.getMoveByName(slug),
  });

  protected readonly loading = this.moveResource.isLoading;
  protected readonly error = computed(() => !!this.moveResource.error());
  protected readonly move = computed<MoveRead | null>(() => this.moveResource.value() ?? null);

  protected readonly accent = computed(() => getTypeColor(this.move()?.type.name));

  private readonly championsChanges = toSignal(
    inject(GameDataService)
      .getChanges('CHAMPIONS')
      .pipe(catchError(() => of(null))),
  );

  protected readonly championsChange = computed(() => {
    const move = this.move();
    return move
      ? (this.championsChanges()?.moves.find((c) => c.moveName === move.name) ?? null)
      : null;
  });

  /** Empty while the changes are loading or failed, so nothing wrong is shown. */
  protected readonly championsDifferences = computed(() => {
    const move = this.move();
    return move && this.championsChanges()
      ? championsDifferences(move, this.championsChange())
      : [];
  });

  constructor() {
    effect(() => {
      if (this.error()) {
        this.seo.setNoindex(isMissingResource(this.moveResource.error()));
        return;
      }
      const move = this.move();
      if (move) {
        this.seo.setPage(moveTitle(move), describeMove(move));
      }
    });

    // An old numeric link: once the move is known, move to its name URL without adding a
    // history entry.
    effect(() => {
      const move = this.move();
      if (move && isLegacyId(this.slug())) {
        void this.router.navigateByUrl(`${MOVE_PAGE_PATH}${move.name}`, { replaceUrl: true });
      }
    });
  }

  protected readonly categoryStyle = computed<CategoryStyle>(() => {
    const rawCategory = this.move()?.category?.toLowerCase() as MoveCategoryKey | undefined;
    return CATEGORY_STYLES[rawCategory ?? DEFAULT_CATEGORY] ?? CATEGORY_STYLES[DEFAULT_CATEGORY];
  });

  protected readonly statTiles = computed<MoveStatTile[]>(() => {
    const move = this.move();
    if (!move) return [];

    return [
      {
        label: 'Power',
        value: move.power ? String(move.power) : NO_VALUE,
        faded: !move.power,
        accent: false,
      },
      {
        label: 'Accuracy',
        value: move.accuracy ? `${move.accuracy}%` : NO_VALUE,
        faded: !move.accuracy,
        accent: false,
      },
      { label: 'PP', value: String(move.pp), faded: false, accent: false },
      {
        label: 'Priority',
        value: move.priority > 0 ? `+${move.priority}` : String(move.priority),
        faded: move.priority === 0,
        accent: false,
      },
      {
        label: 'Effect rate',
        value: move.effectChance ? `${move.effectChance}%` : NO_VALUE,
        faded: !move.effectChance,
        accent: true,
      },
    ];
  });
}
