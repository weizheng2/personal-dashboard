import { Habit } from './habit';
import { addDays, LocalDate, startOfWeek } from '@shared/domain/local-date';

export const GRID_WEEKS = 12;

export interface GridDay {
  readonly date: LocalDate;
  readonly done: boolean;
  readonly isToday: boolean;
  readonly isFuture: boolean;
}

export interface GridWeek {
  readonly monday: LocalDate;
  readonly days: readonly GridDay[];
}

/** Whole weeks from Monday to Sunday, oldest first, ending with the current one. */
export function habitGrid(habit: Habit, today: LocalDate, weeks = GRID_WEEKS): GridWeek[] {
  const completed = new Set(habit.completedDays);
  const firstMonday = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, week) => {
    const monday = addDays(firstMonday, week * 7);
    const days = Array.from({ length: 7 }, (_, weekday) => {
      const date = addDays(monday, weekday);
      return {
        date,
        done: completed.has(date),
        isToday: date === today,
        isFuture: date > today,
      };
    });
    return { monday, days };
  });
}
