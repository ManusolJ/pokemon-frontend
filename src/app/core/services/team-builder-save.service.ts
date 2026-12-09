import { describeHttpError } from '@shared/utils/http-error.util';

import { TeamRead } from '@shared/interfaces/pokemon/team/team-read.interface';
import { TeamCreate } from '@shared/interfaces/pokemon/team/team-create.interface';
import { TeamUpdate } from '@shared/interfaces/pokemon/team/team-update.interface';

import { TeamService } from './team.service';
import { TeamBuilderStateService } from './team-builder-state.service';

import { Observable } from 'rxjs';

import { inject, Injectable, signal } from '@angular/core';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

const LEGACY_DRAFT_MESSAGE =
  "This draft was opened before saves were checked for newer edits, so it can't safely overwrite the saved team. Save it as a new team, or reopen the team and apply your changes again.";

/**
 * Saves the builder draft. It lives at the root, not in the builder component, so a save the
 * user leaves the page during still records the saved team on the draft. Were the request tied
 * to the component, leaving would drop the response while the server kept the team, and the
 * next save would create a second copy.
 */
@Injectable({ providedIn: 'root' })
export class TeamBuilderSaveService {
  private readonly teamService = inject(TeamService);
  private readonly state = inject(TeamBuilderStateService);

  private readonly _saving = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _conflict = signal(false);
  private readonly _savedTeamId = signal<number | null>(null);

  readonly saving = this._saving.asReadonly();
  readonly error = this._error.asReadonly();
  /**
   * The last save was refused because the saved team may have changed since this draft was
   * loaded: the API said so (409), or the draft predates versioning and can't tell.
   */
  readonly conflict = this._conflict.asReadonly();
  /** The team the last save wrote, while the builder still shows that draft. */
  readonly savedTeamId = this._savedTeamId.asReadonly();

  /** Creates the team, or updates the draft's saved team. Ignored while a save is running. */
  save(payload: TeamCreate): void {
    if (this._saving()) {
      return;
    }

    this._error.set(null);
    this._conflict.set(false);
    this._savedTeamId.set(null);

    const request = this.requestFor(payload);
    if (!request) {
      // A draft stored before saves carried a version can't say which copy of the team it
      // started from, so it can't safely overwrite it. Offer the same way out as a real
      // conflict: save it as a new team.
      this._conflict.set(true);
      this._error.set(LEGACY_DRAFT_MESSAGE);
      return;
    }

    this._saving.set(true);

    const sourceId = this.state.sourceTeamId();
    const startedAt = this.state.snapshot();

    request.subscribe({
      next: (saved) => {
        this._saving.set(false);
        this.state.markSaved(saved, startedAt);
        if (this.state.sourceTeamId() === saved.id) {
          this._savedTeamId.set(saved.id);
        }
      },
      error: (error: unknown) => {
        this._saving.set(false);
        if (this.state.snapshot().draftId !== startedAt.draftId) {
          return; // The builder shows another draft now; this error is not about it.
        }
        this._conflict.set(
          sourceId !== null &&
            error instanceof HttpErrorResponse &&
            error.status === HttpStatusCode.Conflict,
        );
        this._error.set(describeHttpError(error, "Couldn't save the team. Please try again."));
      },
    });
  }

  /** Forgets the last save's result. Does nothing while a save is running. */
  clearOutcome(): void {
    if (this._saving()) {
      return;
    }
    this._error.set(null);
    this._conflict.set(false);
    this._savedTeamId.set(null);
  }

  /**
   * A create for a new draft, or an update carrying the version the draft was loaded at. `null`
   * for a draft that has a saved team but no version, which can't be sent safely.
   */
  private requestFor(payload: TeamCreate): Observable<TeamRead> | null {
    const sourceId = this.state.sourceTeamId();
    if (sourceId === null) {
      return this.teamService.createTeam(payload);
    }
    const version = this.state.sourceTeamVersion();
    if (version === null) {
      return null;
    }
    const update: TeamUpdate = { ...payload, version };
    return this.teamService.updateTeam(sourceId, update);
  }
}
