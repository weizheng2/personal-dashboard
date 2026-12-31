import { Component, computed, input, output } from '@angular/core';
import { PeriodSummary } from '../../domain/period-summary';
import { daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { formatDayAndMonth } from '@shared/ui/format';

/** The score of each day. Choosing a day is how it gets changed. */
@Component({
  selector: 'app-score-calendar',
  host: { class: 'card' },
  templateUrl: './score-calendar.component.html',
  styleUrl: './score-calendar.component.css',
})
export class ScoreCalendar {
  readonly summary = input.required<PeriodSummary>();
  readonly chosen = input<LocalDate | null>(null);
  readonly dayChosen = output<LocalDate>();

  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  /** The column of the first day, from 1 for Monday. */
  protected readonly start = computed(() => {
    const { first } = this.summary();
    return daysBetween(startOfWeek(first), first) + 1;
  });
  protected readonly days = computed(() =>
    this.summary().days.map((day) => ({
      ...day,
      number: Number(day.date.slice(8)),
      label: `${formatDayAndMonth(day.date)}, ${day.score === null ? 'no score' : `score ${day.score}`}`,
    })),
  );
}
