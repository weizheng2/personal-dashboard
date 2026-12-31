import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { Target, Tracker } from '../../domain/tracker';
import { GridDay, trackerGrid } from '../../domain/tracker-grid';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { DayBox } from '@shared/ui/day-box/day-box.component';
import { formatMonth, formatShortDay } from '@shared/ui/format';

const DAYS_BY_KEY: Readonly<Record<string, number>> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -7,
  ArrowRight: 7,
};

@Component({
  selector: 'app-tracker-grid',
  imports: [DayBox],
  templateUrl: './tracker-grid.component.html',
  styleUrl: './tracker-grid.component.css',
})
export class TrackerGrid {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly tracker = input.required<Tracker>();
  readonly today = input.required<LocalDate>();
  /** A day to mark, while its amount is shown somewhere else. */
  readonly chosen = input<LocalDate | null>(null);
  readonly dayChosen = output<LocalDate>();

  protected readonly weekdays = ['Mon', '', 'Wed', '', 'Fri', '', ''];
  protected readonly weeks = computed(() =>
    trackerGrid(this.tracker(), this.today()).map((week) => ({
      ...week,
      days: week.days.map((day) => ({ ...day, label: labelOf(day, this.tracker().target) })),
    })),
  );
  protected readonly months = computed(() =>
    this.weeks().map((week, index, weeks) => {
      const month = formatMonth(week.monday);
      const previous = weeks[index - 1];
      // The first label is dropped when the next month would sit on top of it.
      const next = weeks[index + 1];
      const isCrowded = index === 0 && next !== undefined && formatMonth(next.monday) !== month;
      const isNew = previous === undefined || formatMonth(previous.monday) !== month;
      return { monday: week.monday, label: isNew && !isCrowded ? month : '' };
    }),
  );

  /** Only one day is in the tab order; arrow keys reach the others. */
  private readonly lastFocused = signal<LocalDate | null>(null);
  protected readonly tabStop = computed(() => {
    const day = this.lastFocused();
    const first = this.weeks()[0]?.monday;
    return day !== null && first !== undefined && day >= first ? day : this.today();
  });

  protected readonly pointed = signal<LocalDate | null>(null);
  protected readonly hint = computed(() => {
    const date = this.pointed();
    const days = this.weeks().flatMap((week) => week.days);
    return days.find((day) => day.date === date)?.label ?? null;
  });

  protected focusDay(day: LocalDate): void {
    this.lastFocused.set(day);
    this.pointed.set(day);
  }

  protected move(event: KeyboardEvent, from: LocalDate): void {
    const amount = DAYS_BY_KEY[event.key];
    if (amount === undefined) return;
    event.preventDefault();
    this.element.nativeElement
      .querySelector<HTMLButtonElement>(`[data-day="${addDays(from, amount)}"]:enabled`)
      ?.focus();
  }
}

function labelOf({ date, amount, isKept }: GridDay, target: Target): string {
  const day = formatShortDay(date);
  if (target.kind === 'check') return `${day}: ${isKept ? 'done' : 'not done'}`;
  return `${day}: ${amount === null ? 'not logged' : `${amount} ${target.unit}`}`;
}
