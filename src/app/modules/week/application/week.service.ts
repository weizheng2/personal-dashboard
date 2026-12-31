import { inject, Injectable } from '@angular/core';
import { LocalDate } from '@shared/domain/local-date';
import { BalanceArea, rateWeek, weekOn, WeekPlan } from '../domain/week-plan';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';

@Injectable({ providedIn: 'root' })
export class WeekService {
  private readonly store = inject(DashboardStore);

  plan(monday: LocalDate): WeekPlan {
    return weekOn(this.store.dashboard().weeks, monday);
  }

  async rate(monday: LocalDate, area: BalanceArea, rating: number): Promise<void> {
    await this.store.update((dashboard) => {
      const balance = { ...weekOn(dashboard.weeks, monday).balance, [area]: rating };
      return { ...dashboard, weeks: rateWeek(dashboard.weeks, monday, balance) };
    });
  }
}
