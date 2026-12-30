import { CalendarEvent } from '../calendar/calendar-event';
import { DayLog } from '../today/day-log';
import { Goal } from '../goals/goal';
import { Habit } from '../habits/habit';
import { Note } from '../notes/note';
import { Task } from '../tasks/task';
import { WeekPlan } from '../week/week-plan';

export const DASHBOARD_VERSION = 2;

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const ACCENTS = ['ember', 'gold', 'sea', 'rose', 'lilac', 'ink'] as const;
export type Accent = (typeof ACCENTS)[number];

/** Everything the app stores, and the exact content of a backup file. */
export interface Dashboard {
  readonly version: typeof DASHBOARD_VERSION;
  readonly theme: Theme;
  readonly accent: Accent;
  readonly habits: readonly Habit[];
  readonly goals: readonly Goal[];
  readonly tasks: readonly Task[];
  readonly events: readonly CalendarEvent[];
  readonly days: readonly DayLog[];
  readonly weeks: readonly WeekPlan[];
  readonly notes: readonly Note[];
}

export const EMPTY_DASHBOARD: Dashboard = {
  version: DASHBOARD_VERSION,
  theme: 'system',
  accent: 'ember',
  habits: [],
  goals: [],
  tasks: [],
  events: [],
  days: [],
  weeks: [],
  notes: [],
};
