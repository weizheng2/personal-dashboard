import { CalendarEvent } from '@modules/calendar/domain/calendar-event';
import { Dashboard, EMPTY_DASHBOARD } from '@modules/dashboard/domain/dashboard';
import { Goal } from '@modules/goals/domain/goal';
import { Entry, Tracker } from '@modules/trackers/domain/tracker';
import { addDays, localDate, LocalDate } from '@shared/domain/local-date';

export function aTracker(overrides: Partial<Tracker> = {}): Tracker {
  return {
    id: 'tracker-1',
    name: 'Stretch',
    why: '',
    target: { kind: 'check' },
    schedule: { kind: 'daily' },
    status: 'active',
    categories: [],
    entries: [],
    ...overrides,
  };
}

/** The entries of a tracker of ticks. */
export function ticks(dates: readonly LocalDate[]): Entry[] {
  return dates.map((date) => ({ date, categoryId: null, amount: 1 }));
}

export function aGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'goal-1',
    title: 'Grow herbs',
    note: '',
    picture: 'garden',
    due: null,
    measure: {
      kind: 'steps',
      steps: [
        { id: 'step-1', title: 'Buy pots', done: true },
        { id: 'step-2', title: 'Sow seeds', done: false },
      ],
    },
    ...overrides,
  };
}

export function aDashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return { ...EMPTY_DASHBOARD, trackers: [aTracker()], goals: [aGoal()], ...overrides };
}

export function anEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: 'event-1',
    title: 'Swim',
    date: localDate('2026-12-30'),
    start: 540,
    minutes: 60,
    repeat: 'never',
    skippedDays: [],
    until: null,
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
