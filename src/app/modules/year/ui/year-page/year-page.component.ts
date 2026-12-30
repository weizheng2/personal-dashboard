import { Component, computed, inject, linkedSignal } from '@angular/core';
import { HabitsService } from '@modules/habits/application/habits.service';
import { TodayService } from '@modules/today/application/today.service';
import { YearService } from '../../application/year.service';
import { localDate } from '@shared/domain/local-date';
import { streakOf } from '@modules/habits/domain/streak';
import { countOf, formatLongMonth } from '@shared/ui/format';
import { YearGrid } from '../year-grid/year-grid.component';

@Component({
  selector: 'app-year-page',
  imports: [YearGrid],
  templateUrl: './year-page.component.html',
  styleUrl: './year-page.component.css',
})
export class YearPage {
  private readonly service = inject(YearService);
  private readonly habits = inject(HabitsService).habits;
  private readonly today = inject(TodayService).today;

  protected readonly shown = linkedSignal(() => this.service.currentYear());
  protected readonly isCurrent = computed(() => this.shown() === this.service.currentYear());
  protected readonly year = computed(() => this.service.year(this.shown()));
  protected readonly title = computed(() => countOf(this.year().goodDays, 'good day'));

  /** The boxes in words, for screen readers. */
  protected readonly months = computed(() =>
    this.year().months.map((days, index) => {
      const first = localDate(`${this.shown()}-${String(index + 1).padStart(2, '0')}-01`);
      return `${formatLongMonth(first)}: ${countOf(days.filter((day) => day.isGood).length, 'good day')}`;
    }),
  );

  protected readonly totals = computed(() =>
    this.habits().map((habit) => {
      const days = habit.completedDays.filter((day) => day.startsWith(`${this.shown()}-`)).length;
      const { best, unit } = streakOf(habit, this.today());
      return { id: habit.id, name: habit.name, days, best: countOf(best, unit) };
    }),
  );
}
