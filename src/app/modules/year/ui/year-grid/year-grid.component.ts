import { Component, computed, input } from '@angular/core';
import { scoreLevel } from '@modules/today/domain/day-log';
import { daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { Year, YearDay } from '../../domain/year';
import { formatMonth, formatShortDay } from '@shared/ui/format';

/** On a narrow screen the year is cut in two, one half above the other. */
const HALF = 27;

/** A box for each day, with a column for each week. The more of a day got done, the stronger it is. */
@Component({
  selector: 'app-year-grid',
  host: { 'aria-hidden': 'true' },
  templateUrl: './year-grid.component.html',
  styleUrl: './year-grid.component.css',
})
export class YearGrid {
  readonly year = input.required<Year>();
  /** Shows how each day felt instead of what got done. */
  readonly scores = input<ReadonlyMap<LocalDate, number> | null>(null);
  readonly hasLegend = input(true);

  protected readonly levels = [0, 1, 2, 3, 4];

  protected readonly days = computed(() => {
    const days = this.year().months.flat();
    const [first] = days;
    if (!first) return [];
    const monday = startOfWeek(first.date);
    const scores = this.scores();
    return days.map((day) => {
      const index = daysBetween(monday, day.date);
      const week = Math.floor(index / 7);
      const isSecondHalf = week >= HALF;
      const score = scores?.get(day.date) ?? null;
      return {
        ...day,
        level: scores ? scoreLevel(score) : levelOf(day),
        title: day.isFuture
          ? ''
          : `${formatShortDay(day.date)}: ${scores ? (score ?? 'no score') : `${Math.round(day.ratio * 100)}% done`}`,
        month: day.date.endsWith('-01') ? formatMonth(day.date) : '',
        column: week + 1,
        row: (index % 7) + 2,
        narrowColumn: (week % HALF) + 1,
        // Below the seven days of the first half and their month names.
        narrowRow: (index % 7) + (isSecondHalf ? 10 : 2),
        narrowMonthRow: isSecondHalf ? 9 : 1,
      };
    });
  });
  protected readonly weeks = computed(() => this.days().at(-1)?.column ?? 0);
}

/** From 0 for nothing to 4 for everything. From 2 up it is a good day. */
function levelOf({ ratio }: YearDay): number {
  if (ratio === 0) return 0;
  if (ratio < 0.5) return 1;
  if (ratio < 0.75) return 2;
  return ratio < 1 ? 3 : 4;
}
