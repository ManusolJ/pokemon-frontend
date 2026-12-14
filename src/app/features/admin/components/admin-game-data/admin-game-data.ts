import { describeHttpError } from '@shared/utils/http-error.util';
import { CHAMPIONS_MAX_PP } from '@shared/constants/game.constants';

import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { GameMoveChange } from '@shared/interfaces/pokemon/game/game-move-change.interface';
import { GameAbilityChange } from '@shared/interfaces/pokemon/game/game-ability-change.interface';

import { NameNormalizerPipe } from '@shared/pipes/name-normalizer.pipe';

import { GameDataService } from '@core/services/game-data.service';

import { Observable } from 'rxjs';

import { DecimalPipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { inject, signal, computed, Component, ChangeDetectionStrategy } from '@angular/core';

const GAME: Game = 'CHAMPIONS';
const NAME_PATTERN = /^[a-z0-9-]+$/;

/**
 * Admin page for Champions data: what the PokeAPI import stored, and the moves and abilities
 * Champions changed, which PokeAPI doesn't have and are kept here by hand.
 */
@Component({
  imports: [ReactiveFormsModule, NameNormalizerPipe, DecimalPipe],
  selector: 'app-admin-game-data',
  styleUrl: './admin-game-data.css',
  templateUrl: './admin-game-data.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminGameData {
  private readonly gameData = inject(GameDataService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly maxPp = CHAMPIONS_MAX_PP;

  private readonly reload = signal(0);

  private readonly summaryResource = rxResource({
    params: () => this.reload(),
    stream: () => this.gameData.getSummary(GAME),
  });
  private readonly changesResource = rxResource({
    params: () => this.reload(),
    stream: () => this.gameData.getChanges(GAME),
  });

  protected readonly summary = computed(() =>
    this.summaryResource.hasValue() ? this.summaryResource.value() : null,
  );
  protected readonly summaryError = computed(() => !!this.summaryResource.error());
  protected readonly moves = computed(() =>
    this.changesResource.hasValue() ? this.changesResource.value().moves : [],
  );
  protected readonly abilities = computed(() =>
    this.changesResource.hasValue() ? this.changesResource.value().abilities : [],
  );
  protected readonly changesError = computed(() => !!this.changesResource.error());

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly editingMove = signal<string | null>(null);
  protected readonly editingAbility = signal<string | null>(null);

  protected readonly moveForm = this.formBuilder.group({
    moveName: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.pattern(NAME_PATTERN),
    ]),
    power: this.formBuilder.control<number | null>(null, [Validators.min(0), Validators.max(999)]),
    accuracy: this.formBuilder.control<number | null>(null, [
      Validators.min(1),
      Validators.max(100),
    ]),
    pp: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(64)]),
    effectChance: this.formBuilder.control<number | null>(null, [
      Validators.min(1),
      Validators.max(100),
    ]),
    typeName: this.formBuilder.nonNullable.control(''),
    shortEffect: this.formBuilder.nonNullable.control('', Validators.maxLength(1000)),
  });

  protected readonly abilityForm = this.formBuilder.nonNullable.group({
    abilityName: ['', [Validators.required, Validators.pattern(NAME_PATTERN)]],
    shortEffect: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  protected editMove(change: GameMoveChange | null): void {
    this.moveForm.reset({
      moveName: change?.moveName ?? '',
      power: change?.power ?? null,
      accuracy: change?.accuracy ?? null,
      pp: change?.pp ?? null,
      effectChance: change?.effectChance ?? null,
      typeName: change?.typeName ?? '',
      shortEffect: change?.shortEffect ?? '',
    });
    this.editingMove.set(change?.moveName ?? '');
    this.editingAbility.set(null);
  }

  protected editAbility(change: GameAbilityChange | null): void {
    this.abilityForm.reset({
      abilityName: change?.abilityName ?? '',
      shortEffect: change?.shortEffect ?? '',
    });
    this.editingAbility.set(change?.abilityName ?? '');
    this.editingMove.set(null);
  }

  protected cancel(): void {
    this.editingMove.set(null);
    this.editingAbility.set(null);
    this.error.set(null);
  }

  protected saveMove(): void {
    if (this.moveForm.invalid || this.busy()) {
      this.moveForm.markAllAsTouched();
      return;
    }
    const value = this.moveForm.getRawValue();
    this.run(
      this.gameData.saveMoveChange(GAME, value.moveName.trim(), {
        power: value.power,
        accuracy: value.accuracy,
        pp: value.pp,
        effectChance: value.effectChance,
        typeName: value.typeName.trim() || null,
        shortEffect: value.shortEffect.trim() || null,
      }),
      `Saved the changes to ${value.moveName}.`,
    );
  }

  protected removeMove(moveName: string): void {
    this.run(this.gameData.deleteMoveChange(GAME, moveName), `Removed the changes to ${moveName}.`);
  }

  protected saveAbility(): void {
    if (this.abilityForm.invalid || this.busy()) {
      this.abilityForm.markAllAsTouched();
      return;
    }
    const value = this.abilityForm.getRawValue();
    this.run(
      this.gameData.saveAbilityChange(GAME, value.abilityName.trim(), value.shortEffect.trim()),
      `Saved the change to ${value.abilityName}.`,
    );
  }

  protected removeAbility(abilityName: string): void {
    this.run(
      this.gameData.deleteAbilityChange(GAME, abilityName),
      `Removed the change to ${abilityName}.`,
    );
  }

  private run(request: Observable<void>, done: string): void {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.editingMove.set(null);
        this.editingAbility.set(null);
        this.notice.set(done);
        this.reload.update((n) => n + 1);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(describeHttpError(error, "Couldn't save. Please try again."));
      },
    });
  }
}
