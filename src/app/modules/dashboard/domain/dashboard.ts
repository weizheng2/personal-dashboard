import { DayLog } from '@modules/today/domain/day-log';
import { Goal } from '@modules/goals/domain/goal';
import { Todo } from '@modules/todos/domain/todo';
import { Tracker } from '@modules/trackers/domain/tracker';
import { WeekPlan } from '@modules/progress/domain/week-plan';
import { LocalDate } from '@shared/domain/local-date';

export const DASHBOARD_VERSION = 22;

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const ACCENTS = ['gold', 'forest', 'lagoon', 'sea', 'tide', 'blue', 'green', 'ink'] as const;
export type Accent = (typeof ACCENTS)[number];

/** Everything the app stores, and the exact content of a backup file. */
export interface Dashboard {
  readonly version: typeof DASHBOARD_VERSION;
  readonly theme: Theme;
  readonly accent: Accent;
  readonly trackers: readonly Tracker[];
  readonly goals: readonly Goal[];
  /** The id of the goal that Today shows. Without one, or when it is finished, that is the next. */
  readonly goalInFocus: string | null;
  readonly todos: readonly Todo[];
  readonly days: readonly DayLog[];
  readonly weeks: readonly WeekPlan[];
  /** In a backup itself too, so that a device it is imported on knows about it. */
  readonly backedUpOn: LocalDate | null;
}

export const EMPTY_DASHBOARD: Dashboard = {
  version: DASHBOARD_VERSION,
  theme: 'system',
  accent: 'sea',
  trackers: [],
  goals: [],
  goalInFocus: null,
  todos: [],
  days: [],
  weeks: [],
  backedUpOn: null,
};
