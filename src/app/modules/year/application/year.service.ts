import { computed, inject, Injectable } from '@angular/core';
import { DayScore, dayScorer, daysLeftInYear, goodDayStreak, Year, yearOf } from '../domain/year';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';

@Injectable({ providedIn: 'root' })
export class YearService {
  private readonly dashboard = inject(DashboardStore).dashboard;
  private readonly today = inject(TodayService).today;

  readonly currentYear = computed(() => Number(this.today().slice(0, 4)));
  readonly thisYear = computed(() => this.year(this.currentYear()));
  readonly streak = computed(() => goodDayStreak(this.dashboard(), this.today()));
  readonly daysLeft = computed(() => daysLeftInYear(this.today()));
  readonly todayScore = computed<DayScore>(() =>
    dayScorer(this.dashboard(), this.today())(this.today()),
  );

  year(year: number): Year {
    return yearOf(this.dashboard(), year, this.today());
  }
}
