import { Habit, weeklyTarget } from './habit';
import { addDays, LocalDate, startOfWeek } from '@shared/domain/local-date';

export interface Streak {
  readonly current: number;
  readonly best: number;
  readonly unit: 'day' | 'week';
}

export function streakOf(habit: Habit, today: LocalDate): Streak {
  const days = [...new Set(habit.completedDays)].filter((day) => day <= today).sort();
  return habit.schedule.kind === 'daily'
    ? { ...countRuns(days, today, 1), unit: 'day' }
    : {
        ...countRuns(weeksOnTarget(days, weeklyTarget(habit.schedule)), startOfWeek(today), 7),
        unit: 'week',
      };
}

function weeksOnTarget(days: readonly LocalDate[], target: number): LocalDate[] {
  const doneByWeek = new Map<LocalDate, number>();
  for (const day of days) {
    const monday = startOfWeek(day);
    doneByWeek.set(monday, (doneByWeek.get(monday) ?? 0) + 1);
  }
  return [...doneByWeek].filter(([, done]) => done >= target).map(([monday]) => monday);
}

/** Expects sorted periods without repeats. */
export function countRuns(
  periods: readonly LocalDate[],
  currentPeriod: LocalDate,
  periodLength: number,
): { current: number; best: number } {
  let best = 0;
  let run = 0;
  let previous: LocalDate | undefined;
  for (const period of periods) {
    run = previous !== undefined && addDays(previous, periodLength) === period ? run + 1 : 1;
    best = Math.max(best, run);
    previous = period;
  }
  // The current period is still open, so a run that ended just before it is alive.
  const isAlive = previous !== undefined && previous >= addDays(currentPeriod, -periodLength);
  return { current: isAlive ? run : 0, best };
}
