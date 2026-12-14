import { TeamDraft } from '@shared/interfaces/team-builder/member/team-draft.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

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
    strategy: '',
    formatId: null,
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

  it('does not give a draft from before versioning a version it was never built from', () => {
    const state = service();
    state.loadFromTeam(draftOf(7, null));

    state.syncWithServer({ id: 7, version: 3, isPublic: false });

    expect(state.isPrivate()).toBe(true);
    expect(state.sourceTeamVersion()).toBeNull();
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

  describe('unsaved work', () => {
    const member = { name: 'pikachu' } as TeamMember;

    it('is none for a saved team just opened, and some once it is edited', () => {
      const state = service();
      state.loadFromTeam(draftOf(7, 2));
      expect(state.hasUnsavedChanges()).toBe(false);

      state.addMember(0, member);
      expect(state.hasUnsavedChanges()).toBe(true);
    });

    it('counts a copied or new team as unsaved until it is saved', () => {
      const state = service();
      state.loadFromTeam({
        ...draftOf(null, null),
        members: [member, null, null, null, null, null],
      });
      expect(state.hasUnsavedChanges()).toBe(true);

      state.markSaved({ id: 9, version: 0 }, state.snapshot());
      expect(state.hasUnsavedChanges()).toBe(false);
    });

    it('ignores a save that finishes after another draft was loaded', () => {
      const state = service();
      state.setTeamName('First');
      const startedAt = state.snapshot();

      state.loadFromTeam(draftOf(7, 2));
      state.markSaved({ id: 9, version: 0 }, startedAt);

      expect(state.sourceTeamId()).toBe(7);
      expect(state.sourceTeamVersion()).toBe(2);
    });

    it('keeps edits made during a save marked unsaved', () => {
      const state = service();
      state.setTeamName('First');
      const startedAt = state.snapshot();

      state.setTeamName('First, renamed');
      state.markSaved({ id: 9, version: 0 }, startedAt);

      expect(state.sourceTeamId()).toBe(9);
      expect(state.hasUnsavedChanges()).toBe(true);
    });

    it('counts a strategy written on an empty draft as unsaved work', () => {
      const state = service();
      state.setStrategy('## Game plan');

      expect(state.hasUnsavedChanges()).toBe(true);
      expect(state.isDirty()).toBe(true);
    });

    it('survives a reload', () => {
      service().setTeamName('Draft');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [TeamBuilderStateService] });

      expect(service().hasUnsavedChanges()).toBe(true);
    });
  });

  describe('format', () => {
    it('comes from the loaded team, survives a reload and is cleared by a reset', () => {
      service().loadFromTeam({ ...draftOf(7, 2), formatId: 3 });
      expect(service().formatId()).toBe(3);

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [TeamBuilderStateService] });
      expect(service().formatId()).toBe(3);

      service().reset();
      expect(service().formatId()).toBeNull();
    });

    it('counts choosing a format as an edit', () => {
      const state = service();
      state.loadFromTeam(draftOf(7, 2));
      state.setFormat(4);

      expect(state.isDirty()).toBe(true);
      expect(state.formatId()).toBe(4);
    });
  });

  describe('strategy', () => {
    it('comes from the loaded team and is cleared by a reset', () => {
      const state = service();
      state.loadFromTeam({ ...draftOf(7, 2), strategy: 'Lead Incineroar.' });
      expect(state.strategy()).toBe('Lead Incineroar.');

      state.reset();
      expect(state.strategy()).toBe('');
    });

    it('survives a reload', () => {
      service().setStrategy('Lead Incineroar.');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [TeamBuilderStateService] });

      expect(service().strategy()).toBe('Lead Incineroar.');
    });
  });
});
