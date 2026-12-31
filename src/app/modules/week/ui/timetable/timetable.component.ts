import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { CalendarService } from '../../application/calendar.service';
import { TasksService } from '@modules/tasks/application/tasks.service';
import { TodayService } from '@modules/today/application/today.service';
import {
  CalendarEvent,
  changeFrom,
  endOf,
  EventDraft,
  eventsOn,
  MINUTES_PER_DAY,
  placeEvents,
  Scope,
  weekDays,
} from '../../domain/calendar-event';
import { DragKind, dragSpan, Point, Span } from '../../domain/drag';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { formatShortDay, formatTime } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { EventForm } from '../event-form/event-form.component';
import { RepeatChoice, RepeatQuestion } from '../repeat-choice/repeat-choice.component';
import { grabbedPart, trackDrag } from './track-drag';

const BIN = 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5';
const NINE = 9;
/** The timetable shows 6:00 to midnight. Earlier events go above it, with the all-day ones. */
const FIRST_HOUR = 6;
const FIRST_MINUTE = FIRST_HOUR * 60;
const HOURS = Array.from({ length: 24 - FIRST_HOUR }, (_, index) => ({
  hour: FIRST_HOUR + index,
  label: formatTime((FIRST_HOUR + index) * 60),
}));
/** The id of a day of a repeating event while it shows where it would go. */
const PREVIEW = 'preview';

const STEPS: Readonly<Record<string, { readonly days: number; readonly hours: number }>> = {
  ArrowUp: { days: 0, hours: -1 },
  ArrowDown: { days: 0, hours: 1 },
  ArrowLeft: { days: -1, hours: 0 },
  ArrowRight: { days: 1, hours: 0 },
};

interface Editing {
  /** `null` for a new event. */
  readonly id: string | null;
  /** Where the form opened. It stays there while the day and time are typed. */
  readonly date: LocalDate;
  readonly start: number | null;
  /** What the form holds, so dragging the event doesn't undo what is typed. */
  readonly draft: EventDraft;
  /** The day of the event that was opened or dragged. */
  readonly day: LocalDate;
  /** A repeating event that was dragged waits for an answer, with or without the form. */
  readonly isMoved: boolean;
  readonly hasForm: boolean;
  readonly question: RepeatQuestion | null;
}

interface Drag {
  /** `null` for a new event. */
  readonly id: string | null;
  readonly kind: DragKind;
  readonly original: Span;
  readonly span: Span;
}

/**
 * A week of events. Choosing or dragging over empty time adds one there. Choosing an event edits
 * it, and dragging it moves it or changes when it ends. The form does the same without a mouse.
 */
@Component({
  selector: 'app-timetable',
  imports: [ConfirmButton, EventForm, RepeatChoice],
  templateUrl: './timetable.component.html',
  styleUrl: './timetable.component.css',
})
export class Timetable {
  private readonly calendar = inject(CalendarService);
  private readonly tasks = inject(TasksService).tasks;
  private readonly todayService = inject(TodayService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focus = injectFocus();

  private readonly drag = signal<Drag | null>(null);
  protected readonly isDragging = computed(() => this.drag() !== null);
  private dragListeners = new AbortController();

  constructor() {
    const listeners = new AbortController();
    inject(DestroyRef).onDestroy(() => {
      this.dragListeners.abort();
      listeners.abort();
    });
    this.closeOnOutsideClick({ capture: true, signal: listeners.signal });
  }

  readonly monday = input.required<LocalDate>();

  protected readonly today = this.todayService.today;
  private readonly dates = computed(() => weekDays(this.monday()));

  /** Closes when another week is shown. */
  private readonly editing = linkedSignal<LocalDate, Editing | null>({
    source: this.monday,
    computation: () => null,
  });

  protected readonly bin = BIN;
  protected readonly hours = HOURS;
  protected readonly midnight = formatTime(0);

  protected readonly nowHours = computed(() => {
    const hours = this.position(this.todayService.minute());
    return hours >= 0 ? hours : null;
  });

  /** With the dragged event where it would land. */
  private readonly events = computed(() => {
    const drag = this.drag();
    const editing = this.editing();
    return this.calendar.events().flatMap((event) => {
      if (event.id === drag?.id) {
        const day = drag.original.date;
        return changeFrom(event, day, { ...draftOf(event, day), ...drag.span }, 'this', PREVIEW);
      }
      return editing?.isMoved && event.id === editing.id
        ? changeFrom(event, editing.day, editing.draft, 'this', PREVIEW)
        : [event];
    });
  });

  protected readonly days = computed(() => {
    const draft = this.draft();
    return this.dates().map((date) => {
      const events = eventsOn(this.events(), date);
      const allDay = events.find((event) => event.start === null);
      return {
        date,
        name: formatShortDay(date),
        weekday: formatShortDay(date).slice(0, 3),
        dayOfMonth: Number(date.slice(8)),
        slots: HOURS.map(({ hour, label }) => ({ hour, label, id: slotId(date, hour) })),
        allDay,
        isAllDayPreview: allDay?.id === PREVIEW,
        isCovered: allDay !== undefined || (draft?.isAllDay === true && draft.date === date),
        loose: events
          .filter((event) => !isInTimetable(event))
          .map((event) => ({
            event,
            isPreview: event.id === PREVIEW,
            time: event.start === null ? null : formatTime(event.start),
          })),
        due: this.tasks().filter((task) => task.due === date),
        timed: placeEvents(events.filter(isInTimetable)).map(({ event, lane, lanes }) => ({
          event,
          isPreview: event.id === PREVIEW,
          time: `${formatTime(event.start ?? 0)} to ${formatTime(endOf(event))}`,
          top: this.position(event.start ?? 0),
          height: (endOf(event) - (event.start ?? 0)) / 60,
          left: (lane / lanes) * 100,
          width: 100 / lanes,
        })),
      };
    });
  });

  /** The box of an event that isn't saved yet. */
  protected readonly draft = computed(() => {
    const drag = this.drag();
    const editing = this.editing();
    const typed = editing?.id === null ? editing.draft : null;
    const isDragged = drag?.id === null;
    const draft = isDragged ? drag.span : typed;
    if (!draft) return null;
    const start = draft.start ?? 0;
    return {
      date: draft.date,
      isAllDay: draft.start === null,
      isLoose: !isInTimetable(draft),
      title: (drag?.kind !== 'create' && typed?.title.trim()) || 'New event',
      time: `${formatTime(start)} to ${formatTime(endOf(draft))}`,
      top: this.position(start),
      height: (endOf(draft) - start) / 60,
    };
  });
  protected readonly editor = computed(() => {
    const editing = this.editing();
    if (!editing) return null;
    const event = this.find(editing.id);
    if (editing.id !== null && !event) return null;
    return {
      ...editing,
      dayName: formatShortDay(editing.date),
      repeats: event !== undefined && event.repeat !== 'never',
      top: editing.start === null ? 0 : this.position(editing.start),
    };
  });

  private readonly editedId = computed(() => this.editing()?.id);
  protected readonly isDeleting = linkedSignal({ source: this.editedId, computation: () => false });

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
    this.editing.set(openForm(null, date, draft));
  }

  protected edit(event: CalendarEvent, date: LocalDate): void {
    if (event.id !== PREVIEW) this.editing.set(openForm(event.id, date, draftOf(event, date)));
  }

  protected type(draft: EventDraft): void {
    this.editing.update((editing) => editing && { ...editing, draft });
  }

  protected dragNew(pointer: PointerEvent, date: LocalDate): void {
    this.startDrag(pointer, null, 'create', { date, start: 0, minutes: 0 });
  }

  protected dragDraft(pointer: PointerEvent): void {
    const draft = this.editing()?.draft;
    if (draft) this.startDrag(pointer, null, grabbedPart(pointer), spanOf(draft, draft.date));
  }

  protected dragEvent(pointer: PointerEvent, event: CalendarEvent, date: LocalDate): void {
    this.startDrag(pointer, event.id, grabbedPart(pointer), spanOf(event, date));
  }

  protected async save(editing: Editing, draft: EventDraft): Promise<void> {
    const event = this.find(editing.id);
    if (!event) {
      this.editing.set(null);
      this.focusEvent(await this.calendar.add(draft), editing.date);
    } else if (isSameDraft(draft, draftOf(event, editing.day))) {
      this.close(editing);
    } else if (asksWhich(event, draft)) {
      this.editing.set({ ...editing, draft, question: 'change' });
    } else {
      await this.change({ ...editing, draft }, 'all');
    }
  }

  protected askDelete(): void {
    this.editing.update((editing) => editing && { ...editing, question: 'delete' });
  }

  protected answer(editing: Editing, scope: Scope): void {
    if (editing.question === 'delete') this.remove(editing, scope);
    else void this.change(editing, scope);
  }

  protected cancelQuestion(editing: Editing): void {
    if (!editing.hasForm) return this.close(editing);
    this.editing.set({ ...editing, question: null });
    this.focus(editing.question === 'delete' ? '.bin' : 'app-event-form input');
  }

  protected remove({ id, day, date }: Editing, scope: Scope): void {
    if (id !== null) void this.calendar.remove(id, day, scope);
    this.editing.set(null);
    this.focusEvent(null, date);
  }

  private async change({ id, day, draft }: Editing, scope: Scope): Promise<void> {
    this.editing.set(null);
    if (id !== null) this.focusEvent(await this.calendar.edit(id, day, draft, scope), draft.date);
  }

  private find(id: string | null): CalendarEvent | undefined {
    return this.calendar.events().find((event) => event.id === id);
  }

  protected close({ id, day, date, start }: Editing): void {
    this.editing.set(null);
    if (id === null) {
      const hour = Math.floor((start ?? 0) / 60);
      this.focus(
        `[data-slot="${slotId(date, hour)}"]`,
        '[data-slot][tabindex="0"]',
        `[data-add="${date}"]`,
      );
    } else {
      this.focusEvent(id, day);
    }
  }

  /** Touch keeps scrolling the page. */
  private startDrag(down: PointerEvent, id: string | null, kind: DragKind, original: Span): void {
    this.dragListeners.abort();
    const from = this.pointAt(down);
    if (!from || down.button !== 0 || down.pointerType === 'touch') return;
    const limits = { first: FIRST_MINUTE, last: MINUTES_PER_DAY };
    this.dragListeners = trackDrag(down, {
      move: (pointer) => {
        const to = this.pointAt(pointer);
        if (!to) return;
        const span = dragSpan(kind, original, from, to, limits);
        if (!isSameSpan(span, this.drag()?.span)) this.drag.set({ id, kind, original, span });
      },
      drop: () => {
        const drag = this.drag();
        this.drag.set(null);
        if (drag) this.drop(drag);
      },
      cancel: () => {
        this.drag.set(null);
        this.focus('app-event-form input');
      },
    });
  }

  private drop({ id, kind, original, span }: Drag): void {
    const editing = this.editing();
    const { date } = span;
    if (id === null) {
      const typed = kind !== 'create' && editing ? editing.draft : null;
      const draft: EventDraft = { title: '', repeat: 'never', ...typed, ...span };
      this.editing.set(openForm(null, date, draft));
      this.focus('app-event-form input');
      return;
    }
    const event = this.find(id);
    if (!event || isSameSpan(span, original)) return;
    const day = original.date;
    const form = editing?.id === id && editing.hasForm ? editing : null;
    const draft = { ...(form?.draft ?? draftOf(event, day)), ...span };
    if (event.repeat === 'never') {
      void this.calendar.edit(id, day, { ...draftOf(event, day), ...span }, 'all');
      if (!form) return this.focusEvent(id, date);
      this.editing.set(openForm(id, date, draft));
      this.focus('app-event-form input');
      return;
    }
    const moved: Editing = {
      ...openForm(id, date, draft),
      day,
      isMoved: true,
      hasForm: form !== null,
      question: asksWhich(event, draft) ? 'change' : null,
    };
    // An event of every day can only go to another day on its own.
    if (event.repeat === 'daily' && date !== day) void this.change(moved, 'this');
    else this.editing.set(moved);
  }

  /** `null` on a narrow screen, where the days are lists. */
  private pointAt({ clientX, clientY }: PointerEvent): Point | null {
    const columns = [...this.element.nativeElement.querySelectorAll('.slots')].map((column) =>
      column.getBoundingClientRect(),
    );
    const index = Math.max(0, columns.filter(({ left }) => left <= clientX).length - 1);
    const column = columns[index];
    const date = this.dates()[index];
    if (!column?.height || !date) return null;
    const hours = ((clientY - column.top) / column.height) * HOURS.length;
    return { date, minute: FIRST_MINUTE + hours * 60 };
  }

  /**
   * A click on an empty time only closes the form, but one on another event also opens that event.
   * Selecting text in the form may end outside it, so the press counts as well as the click.
   */
  private closeOnOutsideClick(options: AddEventListenerOptions): void {
    const isInside = ({ target }: Event) =>
      target instanceof Element && target.closest('.editor, .draft') !== null;
    let pressedInside = false;
    document.addEventListener('pointerdown', (press) => (pressedInside = isInside(press)), options);
    document.addEventListener(
      'click',
      (click) => {
        const isOwnPress = click.detail > 0 && pressedInside;
        if (!this.editor() || isOwnPress || isInside(click)) return;
        this.editing.set(null);
        if ((click.target as Element).closest('[data-slot]')) click.stopPropagation();
      },
      options,
    );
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
    return (minute - FIRST_MINUTE) / 60;
  }
}

function isInTimetable({ start }: Pick<CalendarEvent, 'start'>): boolean {
  return start !== null && start >= FIRST_MINUTE;
}

function spanOf(event: Pick<CalendarEvent, 'start' | 'minutes'>, date: LocalDate): Span {
  return { date, start: event.start, minutes: endOf(event) - (event.start ?? 0) };
}

function draftOf({ title, start, minutes, repeat }: CalendarEvent, date: LocalDate): EventDraft {
  return { title, date, start, minutes, repeat };
}

function openForm(id: string | null, date: LocalDate, draft: EventDraft): Editing {
  const { start } = draft;
  return { id, date, start, draft, day: date, isMoved: false, hasForm: true, question: null };
}

/** Another repetition only applies from the opened day on, so there is nothing to ask. */
function asksWhich(event: CalendarEvent, draft: EventDraft): boolean {
  return event.repeat !== 'never' && event.repeat === draft.repeat;
}

function isSameDraft(a: EventDraft, b: EventDraft): boolean {
  return isSameSpan(a, b) && a.title.trim() === b.title && a.repeat === b.repeat;
}

function isSameSpan(a: Span, b: Span | undefined): boolean {
  return a.date === b?.date && a.start === b.start && a.minutes === b.minutes;
}

function slotId(date: LocalDate, hour: number): string {
  return `${date} ${hour}`;
}
