import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { REPEATS } from '@domain/calendar/calendar-event';
import { isLocalDate } from '@domain/dates/local-date';
import { EventDraft } from '@domain/quick-add/quick-add';
import { formatTime } from '@ui/shared/format';
import { injectFocus } from '@ui/shared/inject-focus';

const NINE = 9 * 60;

@Component({
  selector: 'app-event-form',
  templateUrl: './event-form.component.html',
  styles: `
    form {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: end;
      gap: var(--space-3);
    }

    .more {
      margin-left: auto;
    }

    .wide {
      grid-column: 1 / -1;
    }

    .check {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-height: var(--control-height);
      font-weight: 500;
    }
  `,
})
export class EventForm {
  readonly event = input.required<EventDraft>();
  /** Starts with only the name and the time. */
  readonly short = input(false);
  readonly saved = output<EventDraft>();
  readonly cancelled = output();

  protected readonly repeats = REPEATS.map((value) => ({
    value,
    label: { never: 'Just once', daily: 'Every day', weekly: 'Every week' }[value],
  }));

  private readonly expanded = signal(false);
  protected readonly isFull = computed(() => !this.short() || this.expanded());

  protected readonly title = linkedSignal(() => this.event().title);
  protected readonly date = linkedSignal<string>(() => this.event().date);
  protected readonly allDay = linkedSignal(() => this.event().start === null);
  protected readonly time = linkedSignal(() => formatTime(this.event().start ?? NINE));
  protected readonly minutes = linkedSignal(() => this.event().minutes);
  protected readonly repeat = linkedSignal(() => this.event().repeat);

  private readonly focus = injectFocus();

  constructor() {
    this.focus('input');
  }

  protected expand(): void {
    this.expanded.set(true);
    this.focus('input[name=date]');
  }

  protected submit(submitted: Event): void {
    submitted.preventDefault();
    const date = this.date();
    const [hours = 0, minutes = 0] = this.time().split(':').map(Number);
    if (!this.title().trim() || !isLocalDate(date)) return;
    this.saved.emit({
      title: this.title(),
      date,
      start: this.allDay() ? null : hours * 60 + minutes,
      minutes: Math.min(1440, Math.max(5, Math.round(this.minutes()) || 60)),
      repeat: this.repeat(),
    });
  }
}
