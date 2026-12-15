import { STATS } from '@shared/constants/stat.constants';
import { memberStats } from '@shared/utils/game-rules.util';
import { natureEffect } from '@shared/utils/nature.util';
import { emptyEvs } from '@shared/utils/stats.util';

import { StatKey } from '@shared/interfaces/team-builder/stats/stat-key.interface';
import { StatName } from '@shared/interfaces/pokemon/nature/stat-name.interface';
import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { StatSpread as StatSpreadValues } from '@shared/interfaces/team-builder/stats/stat-spread.interface';

import { TeamRulesService } from '@core/services/team-rules.service';

import { input, output, inject, computed, Component, ChangeDetectionStrategy } from '@angular/core';

/** HP is absent: no nature changes it. */
const NATURE_STAT_TO_KEY: Readonly<Partial<Record<StatName, StatKey>>> = {
  ATTACK: 'attack',
  DEFENSE: 'defense',
  SPECIAL_ATTACK: 'specialAttack',
  SPECIAL_DEFENSE: 'specialDefense',
  SPEED: 'speed',
};

/**
 * Stats and their training: EVs in Scarlet/Violet and Free build, Stat Points in Champions. The
 * member's `evs` hold whichever the team's game uses.
 */
@Component({
  selector: 'app-stat-spread',
  styleUrl: './stat-spread.css',
  templateUrl: './stat-spread.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatSpread {
  private readonly teamRules = inject(TeamRulesService);

  readonly member = input.required<TeamMember | null>();
  readonly memberChange = output<TeamMember>();

  protected readonly stats = STATS;
  protected readonly training = computed(() => this.teamRules.rules().training);
  /** False while a team's format is loading: its limits aren't known yet, so nothing can change. */
  protected readonly ready = this.teamRules.ready;

  protected readonly used = computed(() => {
    const member = this.member();
    if (!member) {
      return 0;
    }
    return this.stats.reduce((sum, stat) => sum + member.evs[stat.key], 0);
  });

  protected readonly budgetPct = computed(() =>
    Math.min(100, (this.used() / this.training().total) * 100),
  );

  protected readonly overBudget = computed(() => this.used() > this.training().total);

  protected readonly budgetLabel = computed(() => {
    if (!this.ready()) {
      return "Loading the format's rules…";
    }
    const { total, label, singularLabel } = this.training();
    const left = total - this.used();
    const unit = (count: number) => (Math.abs(count) === 1 ? singularLabel : label);
    if (left < 0) {
      return `${-left} ${unit(left)} over the limit`;
    }
    return left === 0 ? `All ${label} assigned` : `${left} ${unit(left)} left`;
  });

  protected readonly calculatedStats = computed<StatSpreadValues | null>(() => {
    const member = this.member();
    return member?.baseStats ? memberStats(member, this.teamRules.rules()) : null;
  });

  protected natureUp(key: StatKey): boolean {
    const effect = natureEffect(this.member()?.nature);
    return effect !== null && NATURE_STAT_TO_KEY[effect.up] === key;
  }

  protected natureDown(key: StatKey): boolean {
    const effect = natureEffect(this.member()?.nature);
    return effect !== null && NATURE_STAT_TO_KEY[effect.down] === key;
  }

  protected step(key: StatKey, direction: 1 | -1): void {
    const member = this.member();
    if (!member || !this.ready()) {
      return;
    }
    const { perStat, total, step } = this.training();
    const cur = member.evs[key];
    let next = Math.max(0, Math.min(perStat, cur + direction * step));
    if (direction > 0) {
      const remaining = total - (this.used() - cur);
      next = Math.min(next, Math.max(0, remaining));
    }
    if (next === cur) {
      return;
    }
    this.memberChange.emit({ ...member, evs: { ...member.evs, [key]: next } });
  }

  protected canRaise(key: StatKey): boolean {
    const member = this.member();
    if (!member || !this.ready()) {
      return false;
    }
    const { perStat, total } = this.training();
    const current = member.evs[key];
    return current < Math.min(perStat, total - (this.used() - current));
  }

  protected max(key: StatKey): void {
    const member = this.member();
    if (!member || !this.ready()) {
      return;
    }
    const { perStat, total } = this.training();
    const others = this.used() - member.evs[key];
    const next = Math.min(perStat, Math.max(0, total - others));
    if (next === member.evs[key]) {
      return;
    }
    this.memberChange.emit({ ...member, evs: { ...member.evs, [key]: next } });
  }

  protected resetAll(): void {
    const member = this.member();
    if (!member || !this.ready()) {
      return;
    }
    this.memberChange.emit({ ...member, evs: emptyEvs() });
  }

  protected fillPct(value: number): number {
    return Math.min(100, (value / this.training().perStat) * 100);
  }
}
