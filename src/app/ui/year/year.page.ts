import { Component, computed, inject, linkedSignal } from '@angular/core';
import { HabitsService } from '@application/habits/habits.service';
import { TodayService } from '@application/today/today.service';
import { YearService } from '@application/year/year.service';
import { localDate } from '@domain/dates/local-date';
import { streakOf } from '@domain/habits/streak';
import { YearDay } from '@domain/year/year';
import { countOf, formatLongMonth, formatMonth, formatShortDay } from '@ui/shared/format';
import { Skyline } from './skyline/skyline.component';

@Component({
  selector: 'app-year-page',
  imports: [Skyline],
  templateUrl: './year.page.html',
  styleUrl: './year.page.css',
})
export class YearPage {
  private readonly service = inject(YearService);
  private readonly habits = inject(HabitsService).habits;
  private readonly today = inject(TodayService).today;

  protected readonly shown = linkedSignal(() => this.service.currentYear());
  protected readonly isCurrent = computed(() => this.shown() === this.service.currentYear());
  protected readonly year = computed(() => this.service.year(this.shown()));
  protected readonly title = computed(() => countOf(this.year().goodDays, 'good day'));

  protected readonly months = computed(() =>
    this.year().months.map((days, index) => {
      const first = localDate(`${this.shown()}-${String(index + 1).padStart(2, '0')}-01`);
      const good = days.filter((day) => day.isGood).length;
      return {
        name: formatMonth(first),
        days,
        good,
        label: `${formatLongMonth(first)}: ${countOf(good, 'good day')}`,
      };
    }),
  );

  protected readonly totals = computed(() =>
    this.habits().map((habit) => {
      const days = habit.completedDays.filter((day) => day.startsWith(`${this.shown()}-`)).length;
      const { best, unit } = streakOf(habit, this.today());
      return { id: habit.id, name: habit.name, days, best: countOf(best, unit) };
    }),
  );

  protected describe(day: YearDay): string {
    return `${formatShortDay(day.date)}: ${Math.round(day.ratio * 100)}% done`;
  }
}
