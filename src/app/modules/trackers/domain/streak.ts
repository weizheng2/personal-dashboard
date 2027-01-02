import { keptDays, Tracker, weeklyTarget } from './tracker';
import { addDays, daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';

/** One missed day is fine, and two in a row end a streak (ADR-022). */
const MOST_DAYS_APART = 2;

export interface Streak {
  readonly current: number;
  readonly best: number;
  readonly unit: 'day' | 'week';
}

export function streakOf(tracker: Tracker, today: LocalDate): Streak {
  const days = keptDays(tracker).filter((day) => day <= today);
  return tracker.schedule.kind === 'daily'
    ? { ...countRuns(days, today, 1, MOST_DAYS_APART), unit: 'day' }
    : {
        ...countRuns(weeksOnTarget(days, weeklyTarget(tracker.schedule)), startOfWeek(today), 7, 1),
        unit: 'week',
      };
}

/** How many days a daily habit was missed up to yesterday, and 0 once today is done. */
export function missedDays(tracker: Tracker, today: LocalDate): number {
  const last = keptDays(tracker)
    .filter((day) => day <= today)
    .at(-1);
  if (tracker.schedule.kind !== 'daily' || last === undefined) return 0;
  return Math.max(0, daysBetween(last, today) - 1);
}

function weeksOnTarget(days: readonly LocalDate[], target: number): LocalDate[] {
  const doneByWeek = new Map<LocalDate, number>();
  for (const day of days) {
    const monday = startOfWeek(day);
    doneByWeek.set(monday, (doneByWeek.get(monday) ?? 0) + 1);
  }
  return [...doneByWeek].filter(([, done]) => done >= target).map(([monday]) => monday);
}

/** Expects sorted periods without repeats. `apart` is how many of them one may be after the last. */
function countRuns(
  periods: readonly LocalDate[],
  currentPeriod: LocalDate,
  periodLength: number,
  apart: number,
): { current: number; best: number } {
  let best = 0;
  let run = 0;
  let previous: LocalDate | undefined;
  for (const period of periods) {
    const isNext = previous !== undefined && addDays(previous, apart * periodLength) >= period;
    run = isNext ? run + 1 : 1;
    best = Math.max(best, run);
    previous = period;
  }
  // The current period is still open, so it can still join the run before it.
  const isAlive =
    previous !== undefined && previous >= addDays(currentPeriod, -apart * periodLength);
  return { current: isAlive ? run : 0, best };
}
