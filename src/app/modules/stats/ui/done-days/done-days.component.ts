import { Component, computed, input } from '@angular/core';
import { daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { formatMonth, formatShortDay } from '@shared/ui/format';

const WEEKDAYS = ['Mon', 'Wed', 'Fri'].map((name, index) => ({ name, row: index * 2 + 2 }));

/** A box for each day, for what is done or not, with a column for each week. */
@Component({
  selector: 'app-done-days',
  host: { role: 'img', '[attr.aria-label]': 'label()', '[style.--weeks]': 'weeks()' },
  templateUrl: './done-days.component.html',
  styleUrl: './done-days.component.css',
})
export class DoneDays {
  readonly label = input.required<string>();
  readonly dates = input.required<readonly LocalDate[]>();
  /** One for each date. */
  readonly done = input.required<readonly boolean[]>();
  readonly tone = input.required<number>();

  protected readonly weekdays = WEEKDAYS;
  protected readonly days = computed(() => {
    const dates = this.dates();
    const [first] = dates;
    if (!first) return [];
    const monday = startOfWeek(first);
    return dates.map((date, index) => {
      const isDone = this.done()[index] ?? false;
      const day = daysBetween(monday, date);
      return {
        date,
        isDone,
        title: `${formatShortDay(date)}: ${isDone ? 'done' : 'not done'}`,
        month: index === 0 || date.endsWith('-01') ? formatMonth(date) : '',
        // Every other month of a year, which has no room for all names on a phone.
        isMinor: dates.length > 200 && Number(date.slice(5, 7)) % 2 === 0,
        // The first column names the days, and the first row the months.
        column: Math.floor(day / 7) + 2,
        row: (day % 7) + 2,
      };
    });
  });
  protected readonly weeks = computed(() => (this.days().at(-1)?.column ?? 2) - 1);
}
