import { computed, inject, Injectable } from '@angular/core';
import { dayScorer, DayScore, daysLeftInYear, goodDayStreak, Year, yearOf } from '../domain/year';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { LocalDate } from '@shared/domain/local-date';

@Injectable({ providedIn: 'root' })
export class YearService {
  private readonly dashboard = inject(DashboardStore).dashboard;
  private readonly today = inject(TodayService).today;

  readonly currentYear = computed(() => Number(this.today().slice(0, 4)));
  readonly thisYear = computed(() => this.year(this.currentYear()));
  readonly streak = computed(() => goodDayStreak(this.dashboard(), this.today()));
  readonly daysLeft = computed(() => daysLeftInYear(this.today()));

  private readonly scoreOf = computed(() => dayScorer(this.dashboard(), this.today()));

  /** How many of the habits that count on a day are kept. */
  on(day: LocalDate): DayScore {
    return this.scoreOf()(day);
  }

  year(year: number): Year {
    return yearOf(this.dashboard(), year, this.today());
  }
}
