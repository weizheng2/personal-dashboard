import { Goal } from './goal';
import { Habit } from './habit';

export const DASHBOARD_VERSION = 1;

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** Everything the app stores, and the exact content of a backup file. */
export interface Dashboard {
  readonly version: typeof DASHBOARD_VERSION;
  readonly theme: Theme;
  readonly habits: readonly Habit[];
  readonly goals: readonly Goal[];
}
