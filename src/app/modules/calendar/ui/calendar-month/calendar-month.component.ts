import { Component, computed, inject, input, output } from '@angular/core';
import { CalendarService } from '../../application/calendar.service';
import { eventsOn } from '../../domain/calendar-event';
import { addDays, daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { shiftPeriod } from '@shared/domain/period';
import { countOf, formatDayAndMonth, formatTime } from '@shared/ui/format';

const SHOWN = 3;

/** The events of a month in whole weeks. Choosing a day is how to add or change them. */
@Component({
  selector: 'app-calendar-month',
  host: { class: 'card' },
  templateUrl: './calendar-month.component.html',
  styleUrl: './calendar-month.component.css',
})
export class CalendarMonth {
  private readonly events = inject(CalendarService).events;

  readonly first = input.required<LocalDate>();
  readonly today = input.required<LocalDate>();
  readonly dayChosen = output<LocalDate>();

  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly days = computed(() => {
    const monday = startOfWeek(this.first());
    const next = shiftPeriod('month', this.first(), 1);
    const length = Math.ceil(daysBetween(monday, next) / 7) * 7;
    return Array.from({ length }, (_, index) => {
      const date = addDays(monday, index);
      const events = eventsOn(this.events(), date);
      return {
        date,
        number: Number(date.slice(8)),
        label: `${formatDayAndMonth(date)}, ${countOf(events.length, 'event')}`,
        isToday: date === this.today(),
        isOutside: date < this.first() || date >= next,
        events: events.slice(0, SHOWN).map(({ id, title, start }) => ({
          id,
          title,
          time: start === null ? '' : formatTime(start),
        })),
        more: Math.max(0, events.length - SHOWN),
      };
    });
  });
}
