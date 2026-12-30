import { addDays, LocalDate, startOfWeek } from './local-date';

export const HABIT_COLORS = ['blue', 'coral', 'green', 'violet'] as const;
export type HabitColor = (typeof HABIT_COLORS)[number];

export type Schedule =
  { readonly kind: 'daily' } | { readonly kind: 'weekly'; readonly timesPerWeek: number };

export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly color: HabitColor;
  readonly schedule: Schedule;
  readonly completedDays: readonly LocalDate[];
}

export interface WeekProgress {
  readonly done: number;
  readonly target: number;
}

/** Seven times a week is the same as daily (ADR-004). */
export function scheduleOf(timesPerWeek: number): Schedule {
  if (!Number.isInteger(timesPerWeek) || timesPerWeek < 1 || timesPerWeek > 7) {
    throw new Error(`Not a valid number of times a week: ${timesPerWeek}`);
  }
  return timesPerWeek === 7 ? { kind: 'daily' } : { kind: 'weekly', timesPerWeek };
}

export function weeklyTarget(schedule: Schedule): number {
  return schedule.kind === 'daily' ? 7 : schedule.timesPerWeek;
}

export function isDoneOn(habit: Habit, day: LocalDate): boolean {
  return habit.completedDays.includes(day);
}

export function toggleDay(habit: Habit, day: LocalDate, today: LocalDate): Habit {
  if (day > today) return habit;
  const completedDays = isDoneOn(habit, day)
    ? habit.completedDays.filter((completed) => completed !== day)
    : [...habit.completedDays, day].sort();
  return { ...habit, completedDays };
}

export function weekProgress(habit: Habit, day: LocalDate): WeekProgress {
  const monday = startOfWeek(day);
  const nextMonday = addDays(monday, 7);
  const done = new Set(habit.completedDays.filter((d) => d >= monday && d < nextMonday)).size;
  return { done, target: weeklyTarget(habit.schedule) };
}
