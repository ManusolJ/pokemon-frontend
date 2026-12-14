import { gameLabel, battleStyleLabel } from '@shared/utils/format-label.util';

import { GameFormatSummary } from '@shared/interfaces/pokemon/format/game-format-summary.interface';

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** A team's format as a label, marked when its regulation has ended. Shows nothing for Free build. */
@Component({
  selector: 'app-format-badge',
  template: `
    @if (format(); as format) {
      <span class="badge format-badge" [title]="details()">
        <i class="pi pi-flag text-[0.625rem]" aria-hidden="true"></i>
        {{ format.name }}
        @if (format.status === 'OUTDATED') {
          <span class="format-badge__outdated">Outdated</span>
        }
      </span>
    }
  `,
  styles: `
    :host {
      display: contents;
    }

    .format-badge {
      max-width: 100%;
      gap: 0.375rem;
    }

    .format-badge__outdated {
      color: var(--color-warning);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormatBadge {
  readonly format = input<GameFormatSummary | null>(null);

  protected readonly details = computed(() => {
    const format = this.format();
    return format ? `${gameLabel(format.game)} · ${battleStyleLabel(format.battleStyle)}` : '';
  });
}
