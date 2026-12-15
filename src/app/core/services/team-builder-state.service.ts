import { TeamDraft } from '@shared/interfaces/team-builder/member/team-draft.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { PersistedState } from '@shared/interfaces/team-builder/member/persisted-state.interface';

import { TeamRead } from '@shared/interfaces/pokemon/team/team-read.interface';

import { computed, Injectable, signal } from '@angular/core';

const SLOT_COUNT = 6;
const STORAGE_KEY = 'teamBuilderState';

/** Identifies the draft as it was when a save started; see {@link TeamBuilderStateService.snapshot}. */
export interface DraftSnapshot {
  readonly draftId: number;
  readonly revision: number;
}

@Injectable({ providedIn: 'root' })
export class TeamBuilderStateService {
  private readonly _teamName = signal('');
  private readonly _isPrivate = signal(true);
  private readonly _strategy = signal('');
  private readonly _formatId = signal<number | null>(null);
  private readonly _activeIndex = signal<number | null>(null);
  private readonly _members = signal<ReadonlyArray<TeamMember | null>>(emptySlots());
  private readonly _sourceTeamId = signal<number | null>(null);
  private readonly _sourceTeamVersion = signal<number | null>(null);
  private readonly _unsaved = signal(false);

  /** Changes whenever a different draft is loaded or the builder is reset. */
  private draftId = 0;
  /** Changes on every edit to the draft's content. */
  private revision = 0;

  readonly teamName = this._teamName.asReadonly();
  readonly isPrivate = this._isPrivate.asReadonly();
  readonly strategy = this._strategy.asReadonly();
  readonly formatId = this._formatId.asReadonly();
  readonly members = this._members.asReadonly();
  readonly activeIndex = this._activeIndex.asReadonly();

  readonly sourceTeamId = this._sourceTeamId.asReadonly();
  readonly sourceTeamVersion = this._sourceTeamVersion.asReadonly();

  readonly activeMember = computed<TeamMember | null>(() => {
    const i = this._activeIndex();
    return i === null ? null : (this._members()[i] ?? null);
  });

  private readonly hasContent = computed(
    () =>
      this._members().some((m) => m !== null) ||
      this._teamName() !== '' ||
      this._strategy().trim() !== '',
  );

  readonly isDirty = computed(
    () => this.hasContent() || !this._isPrivate() || this._formatId() !== null,
  );

  /**
   * The draft holds work that exists nowhere else: edits since it was loaded or last saved, or
   * a new team never saved. Replacing such a draft loses that work, so callers ask first.
   */
  readonly hasUnsavedChanges = computed(() => this._unsaved() && this.hasContent());

  constructor() {
    const saved = loadState();
    if (saved) {
      this._teamName.set(saved.teamName);
      this._isPrivate.set(saved.isPrivate);
      this._strategy.set(saved.strategy ?? '');
      this._formatId.set(saved.formatId ?? null);
      this._members.set(saved.members);
      this._activeIndex.set(saved.activeIndex);
      this._sourceTeamId.set(saved.sourceTeamId ?? null);
      this._sourceTeamVersion.set(saved.sourceTeamVersion ?? null);
      // Drafts stored before this flag existed: a draft with no saved team is unsaved work.
      this._unsaved.set(saved.unsaved ?? saved.sourceTeamId == null);
    }
  }

  setTeamName(name: string): void {
    this._teamName.set(name);
    this.touch();
  }

  setStrategy(strategy: string): void {
    this._strategy.set(strategy);
    this.touch();
  }

  setFormat(formatId: number | null): void {
    this._formatId.set(formatId);
    this.touch();
  }

  /** Sets the format and rebuilds every member for it in one edit, e.g. EVs into Stat Points. */
  applyFormat(formatId: number | null, convert: (member: TeamMember) => TeamMember): void {
    this._formatId.set(formatId);
    this._members.update((members) => members.map((m) => (m === null ? null : convert(m))));
    this.touch();
  }

  togglePrivate(): void {
    this._isPrivate.update((v) => !v);
    this.touch();
  }

  setPrivate(isPrivate: boolean): void {
    this._isPrivate.set(isPrivate);
    this.touch();
  }

  /** Taken when a save starts and handed back to {@link markSaved} when it finishes. */
  snapshot(): DraftSnapshot {
    return { draftId: this.draftId, revision: this.revision };
  }

  /**
   * Records a finished save. With the snapshot taken when the save started:
   * - if another draft was loaded (or the builder reset) meanwhile, the save is ignored, so the
   *   new draft is not tied to the old team;
   * - if the draft was edited meanwhile, it is tied to the saved team but stays unsaved.
   */
  markSaved(team: Pick<TeamRead, 'id' | 'version'>, startedAt?: DraftSnapshot): void {
    if (startedAt && startedAt.draftId !== this.draftId) {
      return;
    }
    this._sourceTeamId.set(team.id);
    this._sourceTeamVersion.set(team.version);
    if (!startedAt || startedAt.revision === this.revision) {
      this._unsaved.set(false);
    }
    this.persist();
  }

  /**
   * Called with the server's copy after the draft's source team was changed outside the
   * builder (visibility toggle, share-link rotation). The draft follows the new visibility and
   * version, so its next save neither reverts the change nor gets refused as stale.
   * Teams other than the draft's source are ignored.
   *
   * A draft stored before versioning keeps no version: it doesn't know which copy of the team it
   * was built from, so adopting the latest version would let it overwrite edits it never saw.
   */
  syncWithServer(team: Pick<TeamRead, 'id' | 'version' | 'isPublic'>): void {
    if (this._sourceTeamId() !== team.id) {
      return;
    }
    this._isPrivate.set(!team.isPublic);
    if (this._sourceTeamVersion() !== null) {
      this._sourceTeamVersion.set(team.version);
    }
    this.persist();
  }

  /**
   * Cuts the draft loose from its saved team, so the next save creates a new one. Used when that
   * team was deleted, and when the user chooses to keep a draft that conflicts with newer edits.
   * Pass a team id to detach only if the draft came from that team.
   */
  detachFromSource(teamId?: number): void {
    if (teamId !== undefined && this._sourceTeamId() !== teamId) {
      return;
    }
    this._sourceTeamId.set(null);
    this._sourceTeamVersion.set(null);
    // The draft is no longer stored anywhere but here.
    this._unsaved.set(true);
    this.persist();
  }

  setActiveIndex(index: number | null): void {
    this._activeIndex.set(index);
    this.persist();
  }

  addMember(slot: number, member: TeamMember): void {
    this._members.update((arr) => arr.map((m, i) => (i === slot ? member : m)));
    this._activeIndex.set(slot);
    this.touch();
  }

  updateActiveMember(updated: TeamMember): void {
    const i = this._activeIndex();
    if (i === null) return;
    this._members.update((arr) => arr.map((m, idx) => (idx === i ? updated : m)));
    this.touch();
  }

  removeMember(slot: number): void {
    this._members.update((arr) => arr.map((m, i) => (i === slot ? null : m)));
    if (this._activeIndex() === slot) {
      const next = this._members().findIndex((m) => m !== null);
      this._activeIndex.set(next === -1 ? null : next);
    }
    this.touch();
  }

  reset(): void {
    this._teamName.set('');
    this._isPrivate.set(true);
    this._strategy.set('');
    this._formatId.set(null);
    this._activeIndex.set(null);
    this._members.set(emptySlots());
    this._sourceTeamId.set(null);
    this._sourceTeamVersion.set(null);
    this._unsaved.set(false);
    this.draftId++;
    localStorage.removeItem(STORAGE_KEY);
  }

  loadFromTeam(draft: TeamDraft): void {
    this._teamName.set(draft.name);
    this._isPrivate.set(draft.isPrivate);
    this._strategy.set(draft.strategy);
    this._formatId.set(draft.formatId);
    this._members.set(draft.members);
    this._activeIndex.set(firstFilledIndex(draft.members));
    this._sourceTeamId.set(draft.sourceId);
    this._sourceTeamVersion.set(draft.sourceVersion);
    // A copy of someone else's team (no source) is new work until saved.
    this._unsaved.set(draft.sourceId === null);
    this.draftId++;
    this.persist();
  }

  private touch(): void {
    this.revision++;
    this._unsaved.set(true);
    this.persist();
  }

  private persist(): void {
    const state: PersistedState = {
      teamName: this._teamName(),
      isPrivate: this._isPrivate(),
      strategy: this._strategy(),
      formatId: this._formatId(),
      members: this._members(),
      activeIndex: this._activeIndex(),
      sourceTeamId: this._sourceTeamId(),
      sourceTeamVersion: this._sourceTeamVersion(),
      unsaved: this._unsaved(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Draft stays in memory for this session.
    }
  }
}

function emptySlots(): ReadonlyArray<TeamMember | null> {
  return Array.from({ length: SLOT_COUNT }, () => null);
}

function firstFilledIndex(members: ReadonlyArray<TeamMember | null>): number | null {
  const index = members.findIndex((member) => member !== null);
  return index === -1 ? null : index;
}

function loadState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as PersistedState | null;
    return hasUsableShape(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function hasUsableShape(state: PersistedState | null): state is PersistedState {
  return state !== null && Array.isArray(state.members) && state.members.length === SLOT_COUNT;
}
