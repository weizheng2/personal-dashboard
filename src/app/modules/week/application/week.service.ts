import { computed, inject, Injectable } from '@angular/core';
import { LocalDate, startOfWeek } from '@shared/domain/local-date';
import { BalanceArea, rateWeek, latestBalance, weekOn, WeekPlan } from '../domain/week-plan';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';

@Injectable({ providedIn: 'root' })
export class WeekService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  readonly balance = computed(() =>
    latestBalance(this.store.dashboard().weeks, startOfWeek(this.today())),
  );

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
