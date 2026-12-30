import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { CalendarService } from '@application/calendar/calendar.service';
import { TasksService } from '@application/tasks/tasks.service';
import { TodayService } from '@application/today/today.service';
import { WeekService } from '@application/week/week.service';
import {
  CalendarEvent,
  endOf,
  eventsOn,
  placeEvents,
  weekDays,
} from '@domain/calendar/calendar-event';
import { addDays, LocalDate, startOfWeek } from '@domain/dates/local-date';
import { EventDraft } from '@domain/quick-add/quick-add';
import { BALANCE_AREAS, BalanceArea, summariseBalance } from '@domain/week/week-plan';
import { BalanceRadar } from '@ui/shared/balance-radar/balance-radar.component';
import { ConfirmButton } from '@ui/shared/confirm-button/confirm-button.component';
import { formatShortDate, formatShortDay, formatTime, formatWeekday } from '@ui/shared/format';
import { injectFocus } from '@ui/shared/inject-focus';
import { QuickAdd } from '@ui/shared/quick-add/quick-add.component';
import { EventForm } from './event-form/event-form.component';

@Component({
  selector: 'app-week-page',
  imports: [BalanceRadar, ConfirmButton, EventForm, QuickAdd],
  templateUrl: './week.page.html',
  styleUrl: './week.page.css',
})
export class WeekPage {
  private readonly calendar = inject(CalendarService);
  private readonly tasks = inject(TasksService).tasks;
  private readonly todayService = inject(TodayService);
  protected readonly today = this.todayService.today;
  protected readonly service = inject(WeekService);
  private readonly focus = injectFocus();

  protected readonly examples = ['Lunch with Sam Friday 1pm', 'Swim every Tue and Fri 6:30am'];
  protected readonly areas = BALANCE_AREAS;

  private readonly thisMonday = computed(() => startOfWeek(this.today()));
  /** Follows the calendar into a new week unless another one was chosen. */
  protected readonly monday = linkedSignal(() => this.thisMonday());
  protected readonly isThisWeek = computed(() => this.monday() === this.thisMonday());
  protected readonly title = computed(
    () => `${formatShortDate(this.monday())} to ${formatShortDate(addDays(this.monday(), 6))}`,
  );
  protected readonly plan = computed(() => this.service.plan(this.monday()));
  protected readonly summary = computed(() => summariseBalance(this.plan().balance));

  private readonly dates = computed(() => weekDays(this.monday()));

  /** From 7:00 to 22:00, or wider when something falls outside. */
  protected readonly hours = computed(() => {
    const timed = this.dates()
      .flatMap((day) => eventsOn(this.calendar.events(), day))
      .filter((event) => event.start !== null);
    const first = Math.min(7, ...timed.map((event) => Math.floor((event.start ?? 0) / 60)));
    const last = Math.max(22, ...timed.map((event) => Math.ceil(endOf(event) / 60)));
    return Array.from({ length: last - first }, (_, index) => ({
      hour: first + index,
      label: formatTime((first + index) * 60),
    }));
  });
  private readonly firstMinute = computed(() => (this.hours()[0]?.hour ?? 0) * 60);

  protected readonly nowHours = computed(() => {
    const hours = (this.todayService.minute() - this.firstMinute()) / 60;
    return hours >= 0 && hours <= this.hours().length ? hours : null;
  });

  protected readonly days = computed(() =>
    this.dates().map((date) => {
      const events = eventsOn(this.calendar.events(), date);
      return {
        date,
        weekday: formatWeekday(date),
        dayOfMonth: Number(date.slice(8)),
        allDay: events.filter((event) => event.start === null),
        due: this.tasks().filter((task) => task.due === date),
        timed: placeEvents(events).map(({ event, lane, lanes }) => ({
          event,
          done: event.doneDays.includes(date),
          time: `${formatTime(event.start ?? 0)} to ${formatTime(endOf(event))}`,
          top: ((event.start ?? 0) - this.firstMinute()) / 60,
          height: (endOf(event) - (event.start ?? 0)) / 60,
          left: (lane / lanes) * 100,
          width: 100 / lanes,
        })),
      };
    }),
  );

  /** The event as it was when opened, so ticking it doesn't undo what is typed in the form. */
  private readonly editing = signal<{ event: CalendarEvent; date: LocalDate } | null>(null);
  protected readonly selected = computed(() => {
    const editing = this.editing();
    const event = this.calendar.events().find(({ id }) => id === editing?.event.id);
    return editing && event
      ? {
          event: editing.event,
          date: editing.date,
          day: formatShortDay(editing.date),
          done: event.doneDays.includes(editing.date),
        }
      : null;
  });

  protected move(weeks: number): void {
    this.monday.update((monday) => addDays(monday, weeks * 7));
    this.editing.set(null);
  }

  protected showThisWeek(): void {
    this.monday.set(this.thisMonday());
    this.editing.set(null);
    this.focus('.previous');
  }

  protected open(event: CalendarEvent, date: LocalDate): void {
    this.editing.set({ event, date });
  }

  protected toggle(id: string, date: LocalDate): void {
    void this.calendar.toggle(id, date);
  }

  protected save(id: string, draft: EventDraft): void {
    void this.calendar.edit(id, draft);
    this.close();
  }

  protected remove(id: string): void {
    void this.calendar.remove(id);
    this.close();
  }

  protected rate(area: BalanceArea, value: string): void {
    void this.service.rate(this.monday(), area, Number(value));
  }

  /** Gives focus back to the event, or to the top of the page when it is gone. */
  protected close(): void {
    const editing = this.editing();
    this.editing.set(null);
    const event = `[data-event=${JSON.stringify(editing?.event.id)}]`;
    this.focus(`${event}[data-day="${editing?.date}"]`, event, '.previous');
  }
}
