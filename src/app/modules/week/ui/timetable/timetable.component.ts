import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { CalendarService } from '../../application/calendar.service';
import { TasksService } from '@modules/tasks/application/tasks.service';
import { TodayService } from '@modules/today/application/today.service';
import { CalendarEvent, endOf, eventsOn, placeEvents, weekDays } from '../../domain/calendar-event';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { EventDraft } from '@modules/quick-add/domain/quick-add';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { formatShortDay, formatTime } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { EventForm } from '../event-form/event-form.component';

const NINE = 9;

const STEPS: Readonly<Record<string, { readonly days: number; readonly hours: number }>> = {
  ArrowUp: { days: 0, hours: -1 },
  ArrowDown: { days: 0, hours: 1 },
  ArrowLeft: { days: -1, hours: 0 },
  ArrowRight: { days: 1, hours: 0 },
};

interface Editing {
  /** `null` for a new event. */
  readonly id: string | null;
  readonly date: LocalDate;
  /** The event as it was when opened, so ticking it doesn't undo what is typed in the form. */
  readonly draft: EventDraft;
}

/** A week of events. Choosing an empty time adds one there, and choosing an event edits it. */
@Component({
  selector: 'app-timetable',
  imports: [ConfirmButton, EventForm],
  templateUrl: './timetable.component.html',
  styleUrl: './timetable.component.css',
})
export class Timetable {
  private readonly calendar = inject(CalendarService);
  private readonly tasks = inject(TasksService).tasks;
  private readonly todayService = inject(TodayService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focus = injectFocus();

  readonly monday = input.required<LocalDate>();

  protected readonly today = this.todayService.today;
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
    const hours = this.position(this.todayService.minute());
    return hours >= 0 && hours <= this.hours().length ? hours : null;
  });

  protected readonly days = computed(() =>
    this.dates().map((date) => {
      const events = eventsOn(this.calendar.events(), date);
      return {
        date,
        name: formatShortDay(date),
        weekday: formatShortDay(date).slice(0, 3),
        dayOfMonth: Number(date.slice(8)),
        slots: this.hours().map(({ hour, label }) => ({ hour, label, id: slotId(date, hour) })),
        allDay: events.filter((event) => event.start === null),
        due: this.tasks().filter((task) => task.due === date),
        timed: placeEvents(events).map(({ event, lane, lanes }) => ({
          event,
          done: event.doneDays.includes(date),
          time: `${formatTime(event.start ?? 0)} to ${formatTime(endOf(event))}`,
          top: this.position(event.start ?? 0),
          height: (endOf(event) - (event.start ?? 0)) / 60,
          left: (lane / lanes) * 100,
          width: 100 / lanes,
        })),
      };
    }),
  );

  /** Closes when another week is shown. */
  private readonly editing = linkedSignal<LocalDate, Editing | null>({
    source: this.monday,
    computation: () => null,
  });
  protected readonly editor = computed(() => {
    const editing = this.editing();
    if (!editing) return null;
    const event = this.calendar.events().find(({ id }) => id === editing.id);
    if (editing.id !== null && !event) return null;
    return {
      ...editing,
      day: formatShortDay(editing.date),
      repeats: editing.draft.repeat !== 'never',
      done: event?.doneDays.includes(editing.date) ?? false,
      top: editing.draft.start === null ? 0 : this.position(editing.draft.start),
    };
  });

  /** Only one empty time is in the tab order; arrow keys reach the others. */
  private readonly lastSlot = signal<{ date: LocalDate; hour: number } | null>(null);
  protected readonly tabStop = computed(() => {
    const last = this.lastSlot();
    if (last && this.dates().includes(last.date)) return slotId(last.date, last.hour);
    const day = this.dates().includes(this.today()) ? this.today() : this.monday();
    return slotId(day, NINE);
  });

  protected focusSlot(date: LocalDate, hour: number): void {
    this.lastSlot.set({ date, hour });
  }

  protected moveSlot(event: KeyboardEvent, date: LocalDate, hour: number): void {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const target = slotId(addDays(date, step.days), hour + step.hours);
    this.element.nativeElement.querySelector<HTMLElement>(`[data-slot="${target}"]`)?.focus();
  }

  /** The lower half of an hour starts at half past. A key press has no position. */
  protected addAt(event: MouseEvent, date: LocalDate, hour: number): void {
    const slot = event.currentTarget as HTMLElement;
    const isLowerHalf = event.detail > 0 && event.offsetY * 2 > slot.offsetHeight;
    this.add(date, hour * 60 + (isLowerHalf ? 30 : 0));
  }

  protected add(date: LocalDate, start = NINE * 60): void {
    const draft: EventDraft = { title: '', date, start, minutes: 60, repeat: 'never' };
    this.editing.set({ id: null, date, draft });
  }

  protected edit(event: CalendarEvent, date: LocalDate): void {
    this.editing.set({ id: event.id, date, draft: event });
  }

  protected toggle(id: string, date: LocalDate): void {
    void this.calendar.toggle(id, date);
  }

  protected async save({ id, date }: Editing, draft: EventDraft): Promise<void> {
    this.editing.set(null);
    const saved = id ?? (await this.calendar.add(draft));
    if (id !== null) await this.calendar.edit(id, draft);
    this.focusEvent(saved, date);
  }

  protected remove(id: string, date: LocalDate): void {
    void this.calendar.remove(id);
    this.editing.set(null);
    this.focusEvent(null, date);
  }

  protected close({ id, date, draft }: Editing): void {
    this.editing.set(null);
    if (id === null) {
      const hour = Math.floor((draft.start ?? 0) / 60);
      this.focus(`[data-slot="${slotId(date, hour)}"]`, `[data-add="${date}"]`);
    } else {
      this.focusEvent(id, date);
    }
  }

  /** Falls back to a place to add one when the event is gone or in another week. */
  private focusEvent(id: string | null, date: LocalDate): void {
    const event = `[data-event=${JSON.stringify(id ?? '')}]`;
    this.focus(
      `${event}[data-day="${date}"]`,
      event,
      '[data-slot][tabindex="0"]',
      `[data-add="${date}"]`,
    );
  }

  /** Hours below the top of the timetable. */
  private position(minute: number): number {
    return (minute - this.firstMinute()) / 60;
  }
}

function slotId(date: LocalDate, hour: number): string {
  return `${date} ${hour}`;
}
