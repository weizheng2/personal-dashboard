import { inject, Injectable } from '@angular/core';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { AreaTrends, areaTrends } from '../domain/area-trend';
import { GoalPace, goalPace } from '../domain/pace';
import { Stats, statsOver } from '../domain/stats';
import { StatsKind, StatsPeriod, statsPeriod } from '../domain/stats-period';

@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly dashboard = inject(DashboardStore).dashboard;
  private readonly today = inject(TodayService).today;

  period(kind: StatsKind, back: number): StatsPeriod {
    return statsPeriod(kind, back, this.today());
  }

  over(period: StatsPeriod): Stats {
    return statsOver(this.dashboard(), period, this.today());
  }

  areas(period: StatsPeriod): AreaTrends {
    return areaTrends(this.dashboard().weeks, period);
  }

  paces(period: StatsPeriod): GoalPace[] {
    const { goals, trackers } = this.dashboard();
    return goals.map((goal) => goalPace(goal, trackers, period, this.today()));
  }
}
