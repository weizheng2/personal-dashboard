import { Component, computed, input, output } from '@angular/core';
import { Month } from '../../domain/month';
import { daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { formatDayAndMonth } from '@shared/ui/format';

/** The score of each day. Choosing a day is how it gets changed. */
@Component({
  selector: 'app-month-calendar',
  host: { class: 'card' },
  templateUrl: './month-calendar.component.html',
  styleUrl: './month-calendar.component.css',
})
export class MonthCalendar {
  readonly month = input.required<Month>();
  readonly chosen = input<LocalDate | null>(null);
  readonly dayChosen = output<LocalDate>();

  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  /** The column of the first day, from 1 for Monday. */
  protected readonly start = computed(() => {
    const { first } = this.month();
    return daysBetween(startOfWeek(first), first) + 1;
  });
  protected readonly days = computed(() =>
    this.month().days.map((day) => ({
      ...day,
      number: Number(day.date.slice(8)),
      label: `${formatDayAndMonth(day.date)}, ${day.score === null ? 'no score' : `score ${day.score}`}`,
    })),
  );
}
