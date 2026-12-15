import { TeamRulesService } from './team-rules.service';
import { FormatService } from './format.service';
import { TeamBuilderStateService } from './team-builder-state.service';

import { GameFormat } from '@shared/interfaces/pokemon/format/game-format.interface';

import { Subject } from 'rxjs';

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/**
 * A team with a format can't know its rules until the format list arrives. Editing waits for
 * it, so a Champions team is never edited with Scarlet/Violet limits in the meantime.
 */
describe('TeamRulesService', () => {
  const regMd = { id: 7, name: 'Reg M-D', game: 'CHAMPIONS' } as GameFormat;
  let loads: Subject<GameFormat[]>;
  let formats: ReturnType<typeof signal<readonly GameFormat[] | null>>;

  function setUp(formatId: number | null) {
    loads = new Subject<GameFormat[]>();
    formats = signal<readonly GameFormat[] | null>(null);
    TestBed.configureTestingModule({
      providers: [
        TeamRulesService,
        { provide: TeamBuilderStateService, useValue: { formatId: signal(formatId) } },
        {
          provide: FormatService,
          useValue: { formats, getAllFormats: () => loads.asObservable() },
        },
      ],
    });
    return TestBed.inject(TeamRulesService);
  }

  it('is ready at once for a Free build', () => {
    const rules = setUp(null);
    expect(rules.ready()).toBe(true);
    expect(rules.rules().game).toBe('SV');
  });

  it('waits for the format list, then follows the format’s game', () => {
    const rules = setUp(7);
    expect(rules.ready()).toBe(false);

    formats.set([regMd]);

    expect(rules.ready()).toBe(true);
    expect(rules.rules().game).toBe('CHAMPIONS');
  });

  it('stops waiting when the list can’t be loaded', () => {
    const rules = setUp(7);
    loads.error(new Error('offline'));

    expect(rules.ready()).toBe(true);
    expect(rules.rules().game).toBe('SV');
  });
});
