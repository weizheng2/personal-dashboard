import { CalendarEvent } from '@domain/calendar/calendar-event';
import { Dashboard, EMPTY_DASHBOARD } from '@domain/dashboard/dashboard';
import { Goal } from '@domain/goals/goal';
import { Habit } from '@domain/habits/habit';
import { addDays, localDate, LocalDate } from '@domain/dates/local-date';
import { Task } from '@domain/tasks/task';

export function aHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    name: 'Stretch',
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
    due: null,
    steps: [
      { id: 'step-1', title: 'Buy pots', done: true },
      { id: 'step-2', title: 'Sow seeds', done: false },
    ],
    ...overrides,
  };
}

export function aDashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return { ...EMPTY_DASHBOARD, habits: [aHabit()], goals: [aGoal()], ...overrides };
}

export function aTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Buy lamps',
    status: 'todo',
    project: '',
    due: null,
    important: false,
    doneOn: null,
    ...overrides,
  };
}

export function anEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: 'event-1',
    title: 'Swim',
    date: localDate('2026-12-30'),
    start: 540,
    minutes: 60,
    repeat: 'never',
    doneDays: [],
    ...overrides,
  };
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
