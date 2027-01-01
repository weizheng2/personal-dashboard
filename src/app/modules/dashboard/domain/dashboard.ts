import { DayLog } from '@modules/today/domain/day-log';
import { Goal } from '@modules/goals/domain/goal';
import { Tracker } from '@modules/trackers/domain/tracker';
import { WeekPlan } from '@modules/progress/domain/week-plan';

export const DASHBOARD_VERSION = 13;

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const ACCENTS = [
  'ember',
  'sunset',
  'gold',
  'forest',
  'lagoon',
  'sea',
  'aurora',
  'lilac',
  'rose',
  'ink',
] as const;
export type Accent = (typeof ACCENTS)[number];

/** How wide a habit in focus can be on Today, in rem. */
export const MIN_HABIT_WIDTH = 18;
export const MAX_HABIT_WIDTH = 40;

/** Everything the app stores, and the exact content of a backup file. */
export interface Dashboard {
  readonly version: typeof DASHBOARD_VERSION;
  readonly theme: Theme;
  readonly accent: Accent;
  /** `null` until it is changed. */
  readonly habitWidth: number | null;
  readonly trackers: readonly Tracker[];
  readonly goals: readonly Goal[];
  readonly days: readonly DayLog[];
  readonly weeks: readonly WeekPlan[];
}

export const EMPTY_DASHBOARD: Dashboard = {
  version: DASHBOARD_VERSION,
  theme: 'system',
  accent: 'ember',
  habitWidth: null,
  trackers: [],
  goals: [],
  days: [],
  weeks: [],
};
