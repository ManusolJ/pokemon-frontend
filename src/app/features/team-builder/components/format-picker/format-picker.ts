import { gameLabel, battleStyleLabel } from '@shared/utils/format-label.util';

import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { GameFormat } from '@shared/interfaces/pokemon/format/game-format.interface';

import { FormatService } from '@core/services/format.service';

import { catchError, of } from 'rxjs';

import { toSignal } from '@angular/core/rxjs-interop';

import {
  input,
  output,
  signal,
  inject,
  computed,
  Component,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';

interface FormatGroup {
  readonly game: Game;
  readonly label: string;
  readonly formats: readonly GameFormat[];
}

const GAME_ORDER: readonly Game[] = ['CHAMPIONS', 'SV'];

/** The builder's format menu: Free build, then the formats grouped by game. */
@Component({
  selector: 'app-format-picker',
  styleUrl: './format-picker.css',
  templateUrl: './format-picker.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close()',
  },
})
export class FormatPicker {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly formatId = input<number | null>(null);
  readonly formatChange = output<number | null>();

  protected readonly open = signal(false);
  protected readonly showOlder = signal(false);

  private readonly formats = toSignal(
    inject(FormatService)
      .getAllFormats()
      .pipe(catchError(() => of(null))),
  );

  protected readonly loadFailed = computed(() => this.formats() === null);

  protected readonly selected = computed(() => {
    const id = this.formatId();
    return id === null ? null : (this.formats()?.find((format) => format.id === id) ?? null);
  });

  protected readonly groups = computed<readonly FormatGroup[]>(() => {
    const shown = (this.formats() ?? []).filter(
      (format) => format.status !== 'OUTDATED' || this.showOlder() || format.id === this.formatId(),
    );
    return GAME_ORDER.map((game) => ({
      game,
      label: gameLabel(game),
      formats: shown.filter((format) => format.game === game),
    })).filter((group) => group.formats.length > 0);
  });

  protected readonly olderCount = computed(
    () => (this.formats() ?? []).filter((format) => format.status === 'OUTDATED').length,
  );

  protected readonly styleLabel = battleStyleLabel;

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  protected close(): void {
    this.open.set(false);
  }

  protected choose(formatId: number | null): void {
    if (formatId !== this.formatId()) {
      this.formatChange.emit(formatId);
    }
    this.close();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }
}
