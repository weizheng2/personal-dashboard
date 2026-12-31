import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { endOf, EventDraft, MINUTES_PER_DAY, REPEATS } from '../../domain/calendar-event';
import { isLocalDate } from '@shared/domain/local-date';
import { formatTime } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';

const NINE = 9 * 60;
const HOUR = 60;
const QUARTERS = Array.from({ length: MINUTES_PER_DAY / 15 }, (_, index) => index * 15);

@Component({
  selector: 'app-event-form',
  templateUrl: './event-form.component.html',
  styleUrl: './event-form.component.css',
})
export class EventForm {
  readonly event = input.required<EventDraft>();
  /** Hides Save while the button beside it asks a question. */
  readonly isConfirming = input(false);
  /** Every valid change, so the timetable can show it before it is saved. */
  readonly changed = output<EventDraft>();
  readonly saved = output<EventDraft>();
  readonly cancelled = output();

  protected readonly repeats = REPEATS.map((value) => ({
    value,
    label: { never: 'Does not repeat', daily: 'Every day', weekly: 'Every week' }[value],
  }));

  protected readonly title = this.field((event) => event.title);
  protected readonly date = this.field<string>((event) => event.date);
  protected readonly allDay = this.field((event) => event.start === null);
  protected readonly repeat = this.field((event) => event.repeat);
  protected readonly start = this.timeField(({ start }) => start, NINE);
  protected readonly end = this.timeField(
    (event) => (event.start === null ? null : endOf(event)),
    NINE + HOUR,
  );

  protected readonly starts = computed(() =>
    withTime(QUARTERS, this.start()).map((minute) => ({ minute, label: formatTime(minute) })),
  );
  /** Every 15 minutes for the first hour, then every 30, with how long the event would last. */
  protected readonly ends = computed(() => {
    const start = this.start();
    const offsets = [
      15,
      30,
      45,
      ...Array.from({ length: 48 }, (_, index) => (index + 1) * 30 + 30),
    ];
    const ends = offsets.map((offset) => start + offset).filter((end) => end < MINUTES_PER_DAY);
    return withTime([...ends, MINUTES_PER_DAY], this.end()).map((minute) => ({
      minute,
      label: `${formatTime(minute)} (${formatLength(minute - start)})`,
    }));
  });

  private readonly draft = computed<EventDraft | null>(() => {
    const date = this.date();
    if (!isLocalDate(date)) return null;
    const times = this.allDay()
      ? { start: null, minutes: this.event().minutes }
      : { start: this.start(), minutes: this.end() - this.start() };
    return { title: this.title(), date, ...times, repeat: this.repeat() };
  });

  constructor() {
    injectFocus()('input');
  }

  /** Moves the end too, so the event stays as long as it was. */
  protected changeStart(start: number): void {
    const minutes = this.end() - this.start();
    this.start.set(start);
    this.end.set(Math.min(MINUTES_PER_DAY, start + minutes));
    this.notify();
  }

  protected notify(): void {
    const draft = this.draft();
    if (draft) this.changed.emit(draft);
  }

  protected submit(submitted: Event): void {
    submitted.preventDefault();
    const draft = this.draft();
    if (draft?.title.trim()) this.saved.emit(draft);
  }

  /** Follows one property of the event, and keeps what is typed when only others change. */
  private field<T>(read: (event: EventDraft) => T) {
    return linkedSignal(computed(() => read(this.event())));
  }

  /** Keeps the last time while the event lasts all day. */
  private timeField(read: (event: EventDraft) => number | null, initial: number) {
    return linkedSignal<number | null, number>({
      source: computed(() => read(this.event())),
      computation: (minute, previous) => minute ?? previous?.value ?? initial,
    });
  }
}

/** Adds a time that isn't in the list, such as 9:10 from plain words. */
function withTime(minutes: readonly number[], minute: number): number[] {
  return [...new Set([...minutes, minute])].sort((a, b) => a - b);
}

/** `45 min`, `1.5 h` or `12:15`. */
function formatLength(minutes: number): string {
  if (minutes < HOUR) return `${minutes} min`;
  return minutes % 30 === 0 ? `${minutes / HOUR} h` : formatTime(minutes).replace(/^0/, '');
}
