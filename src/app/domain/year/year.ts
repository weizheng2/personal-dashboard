import { occursOn } from '../calendar/calendar-event';
import { Dashboard } from '../dashboard/dashboard';
import { addDays, daysBetween, localDate, LocalDate } from '../dates/local-date';
import { countRuns } from '../habits/streak';

export interface DayScore {
  readonly done: number;
  readonly total: number;
}

export interface YearDay {
  readonly date: LocalDate;
  /** How many habits, priorities and events got done. */
  readonly done: number;
  /** From 0 to 1: how much of the day's plan got done. */
  readonly ratio: number;
  readonly isGood: boolean;
  readonly isToday: boolean;
  readonly isFuture: boolean;
}

export interface Year {
  readonly months: readonly (readonly YearDay[])[];
  readonly goodDays: number;
}

/**
 * Counts habits, priorities and events (ADR-005). A daily habit counts from the first day it was
 * done, so a new one doesn't spoil the past. A weekly habit only counts on the days it is done.
 */
export function dayScorer(dashboard: Dashboard, today: LocalDate): (day: LocalDate) => DayScore {
  const habits = dashboard.habits.map((habit) => ({
    isDaily: habit.schedule.kind === 'daily',
    since: habit.completedDays[0] ?? today,
    done: new Set(habit.completedDays),
  }));
  const logs = new Map(dashboard.days.map((log) => [log.date, log]));
  return (day) => {
    const results = [
      ...habits
        .filter((habit) => habit.done.has(day) || (habit.isDaily && day >= habit.since))
        .map((habit) => habit.done.has(day)),
      ...(logs.get(day)?.priorities ?? [])
        .filter((priority) => priority.title.trim())
        .map((priority) => priority.done),
      ...dashboard.events
        .filter((event) => occursOn(event, day))
        .map((event) => event.doneDays.includes(day)),
    ];
    return { done: results.filter(Boolean).length, total: results.length };
  };
}

export function isGoodDay(score: DayScore): boolean {
  return score.done > 0 && score.done * 2 >= score.total;
}

export function yearOf(dashboard: Dashboard, year: number, today: LocalDate): Year {
  const scoreOf = dayScorer(dashboard, today);
  const first = localDate(`${year}-01-01`);
  const length = daysBetween(first, localDate(`${year + 1}-01-01`));
  const months: YearDay[][] = Array.from({ length: 12 }, () => []);
  let goodDays = 0;
  for (let index = 0; index < length; index++) {
    const date = addDays(first, index);
    const isFuture = date > today;
    const score = isFuture ? { done: 0, total: 0 } : scoreOf(date);
    const isGood = isGoodDay(score);
    if (isGood) goodDays++;
    months[Number(date.slice(5, 7)) - 1]?.push({
      date,
      done: score.done,
      ratio: score.total === 0 ? 0 : score.done / score.total,
      isGood,
      isToday: date === today,
      isFuture,
    });
  }
  return { months, goodDays };
}

/** Good days in a row, up to a year back. Today can only add to it, because it isn't over yet. */
export function goodDayStreak(dashboard: Dashboard, today: LocalDate): number {
  const scoreOf = dayScorer(dashboard, today);
  const good = Array.from({ length: 366 }, (_, index) => addDays(today, index - 365)).filter(
    (day) => isGoodDay(scoreOf(day)),
  );
  return countRuns(good, today, 1).current;
}

export function daysLeftInYear(today: LocalDate): number {
  return daysBetween(today, localDate(`${today.slice(0, 4)}-12-31`));
}
