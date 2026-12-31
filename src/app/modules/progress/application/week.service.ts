import { inject, Injectable } from '@angular/core';
import { LocalDate } from '@shared/domain/local-date';
import { PeriodKind, shiftPeriod } from '@shared/domain/period';
import { BalanceArea, isRated, rateWeek, weekOn, WeekPlan } from '../domain/week-plan';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';

@Injectable({ providedIn: 'root' })
export class WeekService {
  private readonly store = inject(DashboardStore);

  plan(monday: LocalDate): WeekPlan {
    return weekOn(this.store.dashboard().weeks, monday);
  }

  /** The rated weeks that start in a month or year. */
  ratedIn(kind: PeriodKind, first: LocalDate): WeekPlan[] {
    const next = shiftPeriod(kind, first, 1);
    return this.store
      .dashboard()
      .weeks.filter((week) => week.monday >= first && week.monday < next && isRated(week));
  }

  async rate(monday: LocalDate, area: BalanceArea, rating: number): Promise<void> {
    await this.store.update((dashboard) => {
      const balance = { ...weekOn(dashboard.weeks, monday).balance, [area]: rating };
      return { ...dashboard, weeks: rateWeek(dashboard.weeks, monday, balance) };
    });
  }
}
