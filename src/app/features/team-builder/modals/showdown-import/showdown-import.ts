import { describeHttpError } from '@shared/utils/http-error.util';
import { parseShowdownPaste } from '@shared/utils/showdown.util';

import { TeamBuilderStateService } from '@core/services/team-builder-state.service';
import { TeamRulesService } from '@core/services/team-rules.service';
import { ShowdownImportError, ShowdownImportService } from '@core/services/showdown-import.service';

import { Modal } from '@shared/components/modal/modal';

import { finalize, Subscription } from 'rxjs';

import {
  input,
  inject,
  output,
  signal,
  effect,
  computed,
  untracked,
  Component,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';

const PLACEHOLDER = `Flutter Mane @ Booster Energy
Ability: Protosynthesis
Level: 50
Tera Type: Fairy
EVs: 4 HP / 252 SpA / 252 Spe
Timid Nature
- Moonblast
- Shadow Ball
- Protect`;

/** Replaces the builder's draft with a team pasted from Pokémon Showdown. */
@Component({
  imports: [Modal],
  selector: 'app-showdown-import',
  templateUrl: './showdown-import.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowdownImportModal {
  private readonly importer = inject(ShowdownImportService);
  protected readonly state = inject(TeamBuilderStateService);
  private readonly teamRules = inject(TeamRulesService);

  readonly open = input.required<boolean>();
  readonly imported = output<void>();
  readonly closed = output<void>();

  protected readonly placeholder = PLACEHOLDER;
  protected readonly text = signal('');
  protected readonly importing = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Set once a team is imported with parts left out; the modal then lists them. */
  protected readonly warnings = signal<readonly string[] | null>(null);

  protected readonly canSubmit = computed(() => !this.importing() && this.text().trim() !== '');

  private pending: Subscription | null = null;

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.text.set('');
          this.error.set(null);
          this.warnings.set(null);
        });
      }
    });
    inject(DestroyRef).onDestroy(() => this.pending?.unsubscribe());
  }

  protected submit(): void {
    if (!this.canSubmit()) {
      return;
    }
    this.error.set(null);
    this.importing.set(true);
    const paste = parseShowdownPaste(this.text());
    const format =
      (paste.formatShowdownId && this.teamRules.formatByShowdownId(paste.formatShowdownId)) ||
      this.teamRules.format();
    this.pending = this.importer
      .resolve(paste, format)
      .pipe(finalize(() => this.importing.set(false)))
      .subscribe({
        next: ({ draft, warnings }) => {
          this.state.loadFromTeam(draft);
          this.imported.emit();
          if (warnings.length === 0) {
            this.closed.emit();
          } else {
            this.warnings.set(warnings);
          }
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof ShowdownImportError
              ? error.message
              : describeHttpError(error, "Couldn't import the team. Please try again."),
          ),
      });
  }

  protected close(): void {
    this.pending?.unsubscribe();
    this.closed.emit();
  }
}
