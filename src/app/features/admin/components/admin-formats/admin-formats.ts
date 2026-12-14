import { describeHttpError } from '@shared/utils/http-error.util';
import { gameLabel, battleStyleLabel } from '@shared/utils/format-label.util';

import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { BattleStyle } from '@shared/interfaces/pokemon/format/battle-style.interface';
import { GameFormat } from '@shared/interfaces/pokemon/format/game-format.interface';
import { GameFormatWrite } from '@shared/interfaces/pokemon/format/game-format-write.interface';

import { FormatService } from '@core/services/format.service';

import { Observable } from 'rxjs';

import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { inject, signal, computed, Component, ChangeDetectionStrategy } from '@angular/core';

const NAME_MAX_LENGTH = 80;
const SHOWDOWN_ID_PATTERN = /^[a-z0-9]*$/;

/** Admin page to create, edit and copy formats. Formats are never deleted. */
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-admin-formats',
  styleUrl: './admin-formats.css',
  templateUrl: './admin-formats.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminFormats {
  private readonly formatService = inject(FormatService);

  private readonly reload = signal(0);
  private readonly formatsResource = rxResource({
    params: () => this.reload(),
    stream: () => this.formatService.getAllFormats(),
  });

  protected readonly formats = computed(() =>
    this.formatsResource.hasValue() ? this.formatsResource.value() : [],
  );
  protected readonly loading = this.formatsResource.isLoading;
  protected readonly loadError = computed(() => !!this.formatsResource.error());

  /** `null` = the form is closed, `'new'` = creating, a number = editing that format. */
  protected readonly editing = signal<number | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly games: readonly Game[] = ['CHAMPIONS', 'SV'];
  protected readonly styles: readonly BattleStyle[] = ['DOUBLES', 'SINGLES'];
  protected readonly gameLabel = gameLabel;
  protected readonly styleLabel = battleStyleLabel;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(NAME_MAX_LENGTH)]],
    game: ['CHAMPIONS' as Game, Validators.required],
    battleStyle: ['DOUBLES' as BattleStyle, Validators.required],
    showdownId: ['', [Validators.maxLength(80), Validators.pattern(SHOWDOWN_ID_PATTERN)]],
    startsOn: [''],
    endsOn: [''],
  });

  protected startCreate(): void {
    this.form.reset();
    this.open('new');
  }

  protected startEdit(format: GameFormat): void {
    this.form.reset({
      name: format.name,
      game: format.game,
      battleStyle: format.battleStyle,
      showdownId: format.showdownId ?? '',
      startsOn: format.startsOn ?? '',
      endsOn: format.endsOn ?? '',
    });
    this.open(format.id);
  }

  protected cancel(): void {
    this.editing.set(null);
    this.error.set(null);
  }

  protected copy(format: GameFormat): void {
    this.run(this.formatService.copyFormat(format.id), (copy) => {
      this.notice.set(`Created "${copy.name}". Edit its name and dates below.`);
      this.startEdit(copy);
    });
  }

  protected save(): void {
    const target = this.editing();
    if (target === null || this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    if (value.startsOn && value.endsOn && value.endsOn < value.startsOn) {
      this.error.set("The end date can't be before the start date.");
      return;
    }

    const payload: GameFormatWrite = {
      name: value.name.trim(),
      game: value.game,
      battleStyle: value.battleStyle,
      showdownId: value.showdownId.trim() || null,
      startsOn: value.startsOn || null,
      endsOn: value.endsOn || null,
    };
    const request =
      target === 'new'
        ? this.formatService.createFormat(payload)
        : this.formatService.updateFormat(target, payload);

    this.run(request, (saved) => {
      this.notice.set(`Saved "${saved.name}".`);
      this.editing.set(null);
    });
  }

  protected statusLabel(format: GameFormat): string {
    return { CURRENT: 'Current', UPCOMING: 'Upcoming', OUTDATED: 'Outdated' }[format.status];
  }

  protected dates(format: GameFormat): string {
    if (!format.startsOn && !format.endsOn) {
      return 'No dates';
    }
    return `${format.startsOn ?? '…'} to ${format.endsOn ?? '…'}`;
  }

  private open(target: number | 'new'): void {
    this.error.set(null);
    this.editing.set(target);
  }

  private run(request: Observable<GameFormat>, done: (format: GameFormat) => void): void {
    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);
    request.subscribe({
      next: (format) => {
        this.saving.set(false);
        this.reload.update((n) => n + 1);
        done(format);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(describeHttpError(error, "Couldn't save the format. Please try again."));
      },
    });
  }
}
