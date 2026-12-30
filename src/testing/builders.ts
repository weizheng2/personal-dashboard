import { Dashboard } from '@domain/dashboard';
import { Goal } from '@domain/goal';
import { Habit } from '@domain/habit';
import { addDays, localDate, LocalDate } from '@domain/local-date';

export function aHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    name: 'Stretch',
    color: 'blue',
    schedule: { kind: 'daily' },
    completedDays: [],
    ...overrides,
  };
}

export function aGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'goal-1',
    title: 'Grow herbs',
    note: '',
    picture: 'garden',
    steps: [
      { id: 'step-1', title: 'Buy pots', done: true },
      { id: 'step-2', title: 'Sow seeds', done: false },
    ],
    ...overrides,
  };
}

export function aDashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return { version: 1, theme: 'system', habits: [aHabit()], goals: [aGoal()], ...overrides };
}

export function days(...values: string[]): LocalDate[] {
  return values.map(localDate);
}

/** Every day from the first to the last, both included. */
export function daysFrom(first: string, last: string): LocalDate[] {
  const result: LocalDate[] = [];
  for (let day = localDate(first); day <= localDate(last); day = addDays(day, 1)) result.push(day);
  return result;
}
