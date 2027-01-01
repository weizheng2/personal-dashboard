import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { logOn } from '@modules/today/domain/day-log';
import { Streak, streakOf } from '@modules/trackers/domain/streak';
import { TrackerDay, trackerDays } from '@modules/trackers/domain/tracker-days';
import { keptDays, Tracker, weeklyTarget } from '@modules/trackers/domain/tracker';
import { LocalDate } from '@shared/domain/local-date';
import { daysOf, PeriodKind } from '@shared/domain/period';

export interface PeriodDay {
  readonly date: LocalDate;
  readonly score: number | null;
  readonly isToday: boolean;
  readonly isFuture: boolean;
}

export interface CategoryTotal {
  readonly name: string;
  readonly amount: number;
}

export interface PeriodHabit {
  readonly tracker: Tracker;
  readonly days: readonly TrackerDay[];
  /** From 0 to 1: how much of what was asked got done, or `null` when nothing was. */
  readonly share: number | null;
  /** The amount of a logged day. */
  readonly average: number | null;
  /** The longest one within the period. */
  readonly streak: Pick<Streak, 'best' | 'unit'>;
  /** All of them, the largest first. Empty for a tracker without categories. */
  readonly categories: readonly CategoryTotal[];
}

export interface DaysSummary {
  readonly days: readonly PeriodDay[];
  readonly habits: readonly PeriodHabit[];
  readonly averageScore: number | null;
  readonly share: number | null;
}

export interface PeriodSummary extends DaysSummary {
  readonly kind: PeriodKind;
  readonly first: LocalDate;
}

/** Expects the first day of the week, month or year. */
export function summarisePeriod(
  dashboard: Dashboard,
  kind: PeriodKind,
  first: LocalDate,
  today: LocalDate,
): PeriodSummary {
  return { kind, first, ...summariseDays(dashboard, daysOf(kind, first), today) };
}

export function summariseDays(
  dashboard: Dashboard,
  dates: readonly LocalDate[],
  today: LocalDate,
): DaysSummary {
  const shownDates = new Set(dates);
  const days = dates.map((date) => ({
    date,
    score: logOn(dashboard.days, date).score,
    isToday: date === today,
    isFuture: date > today,
  }));
  const shown = dashboard.trackers.filter(
    (tracker) =>
      tracker.status !== 'paused' || tracker.entries.some((entry) => shownDates.has(entry.date)),
  );
  const results = shown.map((tracker) => resultOf(tracker, dates, today));
  return {
    days,
    habits: shown.map((tracker) => habitOf(tracker, dates, today)),
    averageScore: mean(days.flatMap(({ score }) => (score === null ? [] : [score]))),
    share: ratio({
      done: sum(results.map(({ done }) => done)),
      asked: sum(results.map(({ asked }) => asked)),
    }),
  };
}

function habitOf(tracker: Tracker, dates: readonly LocalDate[], today: LocalDate): PeriodHabit {
  const days = trackerDays(tracker, dates, today);
  const shownDates = new Set(dates);
  const entries = tracker.entries.filter(({ date }) => shownDates.has(date));
  return {
    tracker,
    days,
    share: ratio(resultOf(tracker, dates, today)),
    average:
      tracker.target.kind === 'check'
        ? null
        : mean(days.flatMap(({ amount }) => (amount === null ? [] : [amount]))),
    streak: streakOf({ ...tracker, entries }, today),
    categories: categoriesOf(tracker, dates),
  };
}

/**
 * Counts from the first day it was logged, and until the last one when it is paused. Today only
 * counts once it is kept, because it isn't over yet.
 */
function resultOf(
  tracker: Tracker,
  dates: readonly LocalDate[],
  today: LocalDate,
): { done: number; asked: number } {
  const kept = new Set(keptDays(tracker));
  const first = tracker.entries[0]?.date;
  if (first === undefined) return { done: 0, asked: 0 };
  const last = tracker.status === 'paused' ? (tracker.entries.at(-1)?.date ?? first) : today;
  const days = dates.filter(
    (date) => date >= first && date <= last && (date < today || kept.has(date)),
  );
  const asked = (days.length * weeklyTarget(tracker.schedule)) / 7;
  // More than a weekly target asks for doesn't make up for another tracker.
  return { done: Math.min(asked, days.filter((date) => kept.has(date)).length), asked };
}

function categoriesOf(tracker: Tracker, dates: readonly LocalDate[]): CategoryTotal[] {
  if (tracker.categories.length === 0) return [];
  const shownDates = new Set(dates);
  const entries = tracker.entries.filter((entry) => shownDates.has(entry.date));
  return [...tracker.categories, { id: null, name: 'Other' }]
    .map(({ id, name }) => ({
      id,
      name,
      amount: sum(entries.filter((entry) => entry.categoryId === id).map((entry) => entry.amount)),
    }))
    .filter(({ id, amount }) => id !== null || amount > 0)
    .map(({ name, amount }) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function ratio({ done, asked }: { done: number; asked: number }): number | null {
  return asked === 0 ? null : done / asked;
}

function mean(values: readonly number[]): number | null {
  return values.length === 0 ? null : sum(values) / values.length;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
