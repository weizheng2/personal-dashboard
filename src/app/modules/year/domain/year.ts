import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { addDays, daysBetween, localDate, LocalDate } from '@shared/domain/local-date';
import { countRuns } from '@modules/trackers/domain/streak';
import { keptDays } from '@modules/trackers/domain/tracker';

export interface DayScore {
  readonly done: number;
  readonly total: number;
}

export interface YearDay {
  readonly date: LocalDate;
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
 * Counts trackers and priorities (ADR-010). A daily tracker counts from the first day it was logged,
 * so a new one doesn't spoil the past, and a paused one until the last. A weekly tracker only counts
 * on the days it is kept.
 */
export function dayScorer(dashboard: Dashboard, today: LocalDate): (day: LocalDate) => DayScore {
  const trackers = dashboard.trackers.map((tracker) => {
    const kept = new Set(keptDays(tracker));
    const first = tracker.entries[0]?.date ?? today;
    const last = tracker.status === 'paused' ? (tracker.entries.at(-1)?.date ?? '') : today;
    const isDaily = tracker.schedule.kind === 'daily';
    return {
      isKept: (day: LocalDate) => kept.has(day),
      counts: (day: LocalDate) => kept.has(day) || (isDaily && day >= first && day <= last),
    };
  });
  const logs = new Map(dashboard.days.map((log) => [log.date, log]));
  return (day) => {
    const results = [
      ...trackers.filter((tracker) => tracker.counts(day)).map((tracker) => tracker.isKept(day)),
      ...(logs.get(day)?.priorities ?? [])
        .filter((priority) => priority.title.trim())
        .map((priority) => priority.done),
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
