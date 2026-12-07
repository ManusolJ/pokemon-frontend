import { TeamDraft } from '@shared/interfaces/team-builder/member/team-draft.interface';

import { TeamBuilderStateService } from './team-builder-state.service';

import { TestBed } from '@angular/core/testing';

const STORAGE_KEY = 'teamBuilderState';

/**
 * The draft remembers which saved team it came from and at what version. Changes made to that
 * team outside the builder must reach the draft, or its next save would either undo them
 * (visibility) or be refused as stale.
 */
describe('TeamBuilderStateService', () => {
  const draftOf = (sourceId: number | null, sourceVersion: number | null): TeamDraft => ({
    name: 'Kanto',
    isPrivate: false,
    members: [null, null, null, null, null, null],
    sourceId,
    sourceVersion,
  });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [TeamBuilderStateService] });
  });

  const service = () => TestBed.inject(TeamBuilderStateService);

  it('follows a visibility change made to its source team elsewhere', () => {
    const state = service();
    state.loadFromTeam(draftOf(7, 2));

    state.syncWithServer({ id: 7, version: 3, isPublic: false });

    expect(state.isPrivate()).toBe(true);
    expect(state.sourceTeamVersion()).toBe(3);
  });

  it('ignores changes to teams the draft did not come from', () => {
    const state = service();
    state.loadFromTeam(draftOf(7, 2));

    state.syncWithServer({ id: 8, version: 9, isPublic: false });

    expect(state.isPrivate()).toBe(false);
    expect(state.sourceTeamVersion()).toBe(2);
  });

  it('detaches from a deleted source team so the next save creates a new one', () => {
    const state = service();
    state.loadFromTeam(draftOf(7, 2));

    state.detachFromSource(8);
    expect(state.sourceTeamId()).toBe(7);

    state.detachFromSource(7);
    expect(state.sourceTeamId()).toBeNull();
    expect(state.sourceTeamVersion()).toBeNull();
  });

  it('records the version the server returned after a save', () => {
    const state = service();

    state.markSaved({ id: 7, version: 4 });

    expect(state.sourceTeamId()).toBe(7);
    expect(state.sourceTeamVersion()).toBe(4);
  });

  it('restores the source version across reloads, and tolerates drafts saved before it existed', () => {
    service().loadFromTeam(draftOf(7, 5));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [TeamBuilderStateService] });
    expect(service().sourceTeamVersion()).toBe(5);

    const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    delete legacy.sourceTeamVersion;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [TeamBuilderStateService] });

    expect(service().sourceTeamId()).toBe(7);
    expect(service().sourceTeamVersion()).toBeNull();
  });
});
