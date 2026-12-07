import { TeamBuilderStateService } from '@core/services/team-builder-state.service';

import { Modal } from '@shared/components/modal/modal';

import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

/**
 * Asks before a team is opened in the builder over a draft with unsaved work. Opening replaces
 * the draft, and the builder keeps only one.
 */
@Component({
  imports: [Modal],
  selector: 'app-replace-draft-modal',
  templateUrl: './replace-draft-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReplaceDraftModal {
  protected readonly draft = inject(TeamBuilderStateService);

  readonly open = input.required<boolean>();
  /** The team that would replace the draft. */
  readonly teamName = input<string>('');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
