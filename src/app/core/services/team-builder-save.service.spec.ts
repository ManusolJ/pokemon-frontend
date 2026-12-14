import { TeamRead } from '@shared/interfaces/pokemon/team/team-read.interface';
import { TeamCreate } from '@shared/interfaces/pokemon/team/team-create.interface';
import { TeamUpdate } from '@shared/interfaces/pokemon/team/team-update.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { MAX_STRATEGY_LENGTH } from '@shared/constants/teams.constants';

import { TeamService } from './team.service';
import { TokenService } from './token.service';
import { TeamBuilderSaveService } from './team-builder-save.service';
import { TeamBuilderStateService } from './team-builder-state.service';

import { Subject } from 'rxjs';

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/**
 * The server keeps a team as soon as it commits, whether or not the page is still there to read
 * the reply. The draft must learn the new team's id from that reply, or its next save would
 * POST a second copy.
 */
describe('TeamBuilderSaveService', () => {
  let replies: Subject<TeamRead>;
  let creates: number;
  let updates: number[];
  let updateBodies: TeamUpdate[];

  const payload: TeamCreate = {
    name: 'Kanto',
    isPublic: false,
    strategy: '',
    formatId: null,
    pokemon: [],
  };
  const saved = (id: number, version = 0) => ({ id, version }) as TeamRead;

  beforeEach(() => {
    localStorage.clear();
    replies = new Subject<TeamRead>();
    creates = 0;
    updates = [];
    updateBodies = [];

    const teamService = {
      createTeam: () => {
        creates++;
        return replies.asObservable();
      },
      updateTeam: (id: number, body: TeamUpdate) => {
        updates.push(id);
        updateBodies.push(body);
        return replies.asObservable();
      },
    };

    TestBed.configureTestingModule({
      providers: [
        TeamBuilderSaveService,
        TeamBuilderStateService,
        { provide: TeamService, useValue: teamService },
        { provide: TokenService, useValue: { isAuthenticated: signal(true) } },
      ],
    });
  });

  const saver = () => TestBed.inject(TeamBuilderSaveService);
  const state = () => TestBed.inject(TeamBuilderStateService);

  it('ties the draft to the created team, so the next save updates it', () => {
    state().setTeamName('Kanto');
    saver().save(payload);
    replies.next(saved(12));
    replies.complete();

    expect(state().sourceTeamId()).toBe(12);
    expect(saver().savedTeamId()).toBe(12);

    replies = new Subject<TeamRead>();
    saver().save(payload);

    expect(creates).toBe(1);
    expect(updates).toEqual([12]);
  });

  it('ignores a second save while one is running', () => {
    saver().save(payload);
    saver().save(payload);

    expect(creates).toBe(1);
    expect(saver().saving()).toBe(true);
  });

  it('keeps the result of a running save when the builder asks to clear it', () => {
    saver().save(payload);
    saver().clearOutcome();
    replies.next(saved(12));

    expect(saver().savedTeamId()).toBe(12);
  });

  it('does not tie a draft loaded during the save to the saved team', () => {
    state().setTeamName('First');
    saver().save(payload);

    state().loadFromTeam({
      name: 'Other',
      isPrivate: true,
      strategy: '',
      formatId: null,
      members: [null, null, null, null, null, null],
      sourceId: 7,
      sourceVersion: 3,
    });
    replies.next(saved(12));

    expect(state().sourceTeamId()).toBe(7);
    expect(saver().savedTeamId()).toBeNull();
  });

  it('sends the version the draft was loaded at, so the API can refuse a stale save', () => {
    state().loadFromTeam(draftOf(7, 3));

    saver().save(payload);

    expect(updates).toEqual([7]);
    expect(updateBodies[0].version).toBe(3);
  });

  it('does not overwrite the saved team from a draft that predates versioning, and offers to save it as new', () => {
    state().loadFromTeam(draftOf(7, null));

    saver().save(payload);

    expect(updates).toEqual([]);
    expect(creates).toBe(0);
    expect(saver().saving()).toBe(false);
    expect(saver().conflict()).toBe(true);
    expect(saver().error()).not.toBeNull();
  });
});

describe('TeamBuilderSaveService draft saves', () => {
  let createBodies: TeamCreate[];

  const member = {
    pokemonId: 727,
    name: 'incineroar',
    nickname: '',
    level: 50,
    shiny: false,
    ability: { id: 1, name: 'intimidate' },
    nature: null,
    item: null,
    teraType: null,
    evs: { hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 },
    ivs: { hp: 31, attack: 31, defense: 31, specialAttack: 31, specialDefense: 31, speed: 31 },
    moves: [{ id: 5, name: 'fake-out' }, null, null, null],
  } as unknown as TeamMember;

  beforeEach(() => {
    localStorage.clear();
    createBodies = [];
    TestBed.configureTestingModule({
      providers: [
        TeamBuilderSaveService,
        TeamBuilderStateService,
        {
          provide: TeamService,
          useValue: {
            createTeam: (body: TeamCreate) => {
              createBodies.push(body);
              return new Subject<TeamRead>();
            },
          },
        },
        { provide: TokenService, useValue: { isAuthenticated: signal(true) } },
      ],
    });
    const state = TestBed.inject(TeamBuilderStateService);
    state.setTeamName('Sun Room');
    state.addMember(0, member);
  });

  it('sends the strategy with the team, trimmed', () => {
    TestBed.inject(TeamBuilderStateService).setStrategy('\n## Game plan\n\nLead Incineroar.\n\n');
    TestBed.inject(TeamBuilderSaveService).saveDraft();

    expect(createBodies).toHaveLength(1);
    expect(createBodies[0].strategy).toBe('## Game plan\n\nLead Incineroar.');
    expect(createBodies[0].pokemon[0].moveIds).toEqual([5]);
  });

  it('refuses a strategy over the limit before sending anything', () => {
    TestBed.inject(TeamBuilderStateService).setStrategy('a'.repeat(MAX_STRATEGY_LENGTH + 1));
    const saver = TestBed.inject(TeamBuilderSaveService);

    expect(saver.blocker()).toContain('strategy');
    saver.saveDraft();
    expect(createBodies).toHaveLength(0);
  });
});

function draftOf(sourceId: number | null, sourceVersion: number | null) {
  return {
    name: 'Kanto',
    isPrivate: true,
    strategy: '',
    formatId: null,
    members: [null, null, null, null, null, null],
    sourceId,
    sourceVersion,
  };
}
