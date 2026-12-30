import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { Habit } from '../../domain/habit';
import { GridDay, habitGrid } from '../../domain/habit-grid';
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
  selector: 'app-habit-grid',
  imports: [DayBox],
  templateUrl: './habit-grid.component.html',
  styleUrl: './habit-grid.component.css',
})
export class HabitGrid {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly habit = input.required<Habit>();
  readonly today = input.required<LocalDate>();
  readonly dayToggled = output<LocalDate>();

  protected readonly weekdays = ['Mon', '', 'Wed', '', 'Fri', '', ''];
  protected readonly weeks = computed(() =>
    habitGrid(this.habit(), this.today()).map((week) => ({
      ...week,
      days: week.days.map((day) => ({ ...day, label: labelOf(day) })),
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

function labelOf(day: GridDay): string {
  return `${formatShortDay(day.date)}: ${day.done ? 'done' : 'not done'}`;
}
