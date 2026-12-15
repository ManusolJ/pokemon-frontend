import { rulesFor } from '@shared/utils/game-rules.util';

import { Game } from '@shared/interfaces/pokemon/format/game.interface';
import { GameFormat } from '@shared/interfaces/pokemon/format/game-format.interface';

import { FormatService } from './format.service';
import { TeamBuilderStateService } from './team-builder-state.service';

import { computed, inject, Injectable, signal } from '@angular/core';

/** The game rules the builder's draft follows, from its format. */
@Injectable({ providedIn: 'root' })
export class TeamRulesService {
  private readonly state = inject(TeamBuilderStateService);
  private readonly formatService = inject(FormatService);

  private readonly loadFailed = signal(false);
  private readonly formats = computed(() => this.formatService.formats() ?? []);

  /**
   * Whether the draft's rules are known. A team with a format has to wait for the format list;
   * until then its rules would be guessed as Scarlet/Violet's. If the list can't be loaded, the
   * builder carries on with those rather than stay locked.
   */
  readonly ready = computed(
    () =>
      this.state.formatId() === null || this.formatService.formats() !== null || this.loadFailed(),
  );

  readonly format = computed(() => this.formatById(this.state.formatId()));
  readonly game = computed<Game | null>(() => this.format()?.game ?? null);
  readonly rules = computed(() => rulesFor(this.game()));

  constructor() {
    this.formatService.getAllFormats().subscribe({ error: () => this.loadFailed.set(true) });
  }

  formatById(id: number | null): GameFormat | null {
    return id === null ? null : (this.formats().find((format) => format.id === id) ?? null);
  }

  formatByShowdownId(showdownId: string): GameFormat | null {
    return this.formats().find((format) => format.showdownId === showdownId) ?? null;
  }
}
