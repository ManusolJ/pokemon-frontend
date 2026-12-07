import { AdminService } from '@core/services/admin.service';

import { UsageStats } from '@shared/interfaces/pokemon/admin/usage-stats.interface';

import { AdminUsage } from './admin-usage';

import { of } from 'rxjs';

import { TestBed } from '@angular/core/testing';

describe('AdminUsage', () => {
  const stats: UsageStats = {
    generatedAt: '2026-12-07T12:00:00Z',
    days: 3,
    totals: { users: 12, teams: 30, publicTeams: 9, likes: 4 },
    activeUsers1d: 2,
    activeUsers7d: 5,
    teamsEdited: 3,
    daily: [
      { day: '2026-12-05', registrations: 1, teamsCreated: 4, likes: 0 },
      { day: '2026-12-06', registrations: 0, teamsCreated: 2, likes: 0 },
      { day: '2026-12-07', registrations: 3, teamsCreated: 0, likes: 0 },
    ],
    topPokemon: [{ pokemonId: 445, name: 'garchomp', teams: 7 }],
    missedSearches: [
      { resource: 'Pokemon', term: 'pikachuu', count: 3, lastSeen: '2026-12-07T10:00:00Z' },
    ],
  };

  let requestedDays: number[];

  beforeEach(() => {
    requestedDays = [];
    TestBed.configureTestingModule({
      imports: [AdminUsage],
      providers: [
        {
          provide: AdminService,
          useValue: {
            getUsageStats: (days: number) => {
              requestedDays.push(days);
              return of(stats);
            },
          },
        },
      ],
    });
  });

  const render = async () => {
    const fixture = TestBed.createComponent(AdminUsage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('shows totals, one bar per day scaled to the busiest day, and both lists', async () => {
    const page = await render();

    expect(requestedDays).toEqual([30]);
    expect(page.textContent).toContain('Garchomp');
    expect(page.textContent).toContain('pikachuu');

    const charts = page.querySelectorAll('figure.chart');
    expect(charts).toHaveLength(3);
    const heights = [...charts[0].querySelectorAll<HTMLElement>('.bar')].map(
      (bar) => bar.style.height,
    );
    expect(heights.map((h) => Math.round(parseFloat(h)))).toEqual([33, 0, 100]);
  });

  it('keeps an all-zero series flat instead of dividing by zero', async () => {
    const page = await render();

    const likes = page.querySelectorAll('figure.chart')[2];
    const heights = [...likes.querySelectorAll<HTMLElement>('.bar')].map((bar) => bar.style.height);
    expect(heights).toEqual(['0%', '0%', '0%']);
  });
});
