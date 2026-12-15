import { COPIED_FEEDBACK_MS } from '@shared/constants/teams.constants';

import { copyToClipboard } from '@shared/utils/share.util';
import { toShowdownPaste } from '@shared/utils/showdown.util';
import { startingLevel } from '@shared/utils/game-rules.util';

import { TeamBuilderStateService } from '@core/services/team-builder-state.service';
import { TeamRulesService } from '@core/services/team-rules.service';

import { Modal } from '@shared/components/modal/modal';

import {
  input,
  inject,
  output,
  signal,
  computed,
  Component,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';

/** The builder's team as Showdown text, to paste into Showdown or PokéPaste. */
@Component({
  imports: [Modal],
  selector: 'app-showdown-export',
  templateUrl: './showdown-export.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowdownExportModal {
  private readonly state = inject(TeamBuilderStateService);

  readonly open = input.required<boolean>();
  readonly closed = output<void>();

  private readonly teamRules = inject(TeamRulesService);

  protected readonly paste = computed(() =>
    toShowdownPaste(this.state.members(), {
      formatShowdownId: this.teamRules.format()?.showdownId,
      teamName: this.state.teamName(),
      defaultLevel: startingLevel(this.teamRules.rules()),
    }),
  );
  protected readonly copied = signal(false);
  protected readonly copyFailed = signal(false);

  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimer));
  }

  protected async copy(): Promise<void> {
    const ok = await copyToClipboard(this.paste());
    this.copied.set(ok);
    this.copyFailed.set(!ok);
    clearTimeout(this.copiedTimer);
    if (ok) {
      this.copiedTimer = setTimeout(() => this.copied.set(false), COPIED_FEEDBACK_MS);
    }
  }

  protected close(): void {
    this.copyFailed.set(false);
    this.closed.emit();
  }
}
