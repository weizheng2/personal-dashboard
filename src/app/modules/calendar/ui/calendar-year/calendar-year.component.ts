import { Component, computed, inject, input, output } from '@angular/core';
import { CalendarService } from '../../application/calendar.service';
import { eventsOn } from '../../domain/calendar-event';
import { daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { daysOf, shiftPeriod } from '@shared/domain/period';
import { countOf, formatLongMonth } from '@shared/ui/format';

/** Twelve small months, with the days that have events marked. */
@Component({
  selector: 'app-calendar-year',
  templateUrl: './calendar-year.component.html',
  styleUrl: './calendar-year.component.css',
})
export class CalendarYear {
  private readonly events = inject(CalendarService).events;

  readonly first = input.required<LocalDate>();
  readonly today = input.required<LocalDate>();
  readonly monthChosen = output<LocalDate>();

  protected readonly months = computed(() =>
    Array.from({ length: 12 }, (_, index) => {
      const first = shiftPeriod('month', this.first(), index);
      const days = daysOf('month', first).map((date) => ({
        date,
        number: Number(date.slice(8)),
        count: eventsOn(this.events(), date).length,
        isToday: date === this.today(),
      }));
      const busy = days.filter((day) => day.count > 0).length;
      return {
        first,
        name: formatLongMonth(first),
        label: `${formatLongMonth(first)}, ${countOf(busy, 'day')} with events`,
        /** The column of the first day, from 1 for Monday. */
        start: daysBetween(startOfWeek(first), first) + 1,
        days,
      };
    }),
  );
}
