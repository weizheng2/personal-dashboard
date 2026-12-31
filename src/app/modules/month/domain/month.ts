import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { logOn } from '@modules/today/domain/day-log';
import { amountOn, keptDays, Tracker, weeklyTarget } from '@modules/trackers/domain/tracker';
import { dayScorer, isGoodDay } from '@modules/year/domain/year';
import { addDays, daysBetween, localDate, LocalDate } from '@shared/domain/local-date';

export interface MonthDay {
  readonly date: LocalDate;
  readonly score: number | null;
  readonly isToday: boolean;
  readonly isFuture: boolean;
}

export interface HabitDay {
  readonly date: LocalDate;
  /** `null` when nothing was logged. */
  readonly amount: number | null;
  readonly isKept: boolean;
  readonly isToday: boolean;
  readonly isFuture: boolean;
}

export interface CategoryTotal {
  readonly name: string;
  readonly amount: number;
}

export interface MonthHabit {
  readonly tracker: Tracker;
  readonly days: readonly HabitDay[];
  /** From 0 to 1: how much of what was asked got done, or `null` when nothing was. */
  readonly share: number | null;
  /** The amount of a logged day. */
  readonly average: number | null;
  /** How many days a miss lasted, for a daily tracker that was picked up again this month. */
  readonly missedInARow: number | null;
  /** The largest first. Empty for a tracker without categories. */
  readonly categories: readonly CategoryTotal[];
}

export interface Month {
  readonly first: LocalDate;
  readonly days: readonly MonthDay[];
  readonly habits: readonly MonthHabit[];
  readonly goodDays: number;
  readonly averageScore: number | null;
  readonly share: number | null;
}

export function startOfMonth(day: LocalDate): LocalDate {
  return localDate(`${day.slice(0, 7)}-01`);
}

export function addMonths(first: LocalDate, amount: number): LocalDate {
  const index = Number(first.slice(0, 4)) * 12 + Number(first.slice(5, 7)) - 1 + amount;
  const [year, month] = [Math.floor(index / 12), (index % 12) + 1];
  return localDate(`${year}-${String(month).padStart(2, '0')}-01`);
}

export function monthOf(dashboard: Dashboard, first: LocalDate, today: LocalDate): Month {
  const length = daysBetween(first, addMonths(first, 1));
  const dates = Array.from({ length }, (_, index) => addDays(first, index));
  const scoreOf = dayScorer(dashboard, today);
  const days = dates.map((date) => ({
    date,
    score: logOn(dashboard.days, date).score,
    isToday: date === today,
    isFuture: date > today,
  }));
  const shown = dashboard.trackers.filter(
    (tracker) =>
      tracker.status !== 'paused' ||
      tracker.entries.some((entry) => entry.date.startsWith(first.slice(0, 7))),
  );
  const results = shown.map((tracker) => resultOf(tracker, dates, today));
  return {
    first,
    days,
    habits: shown.map((tracker) => habitOf(tracker, dates, today)),
    goodDays: dates.filter((date) => date <= today && isGoodDay(scoreOf(date))).length,
    averageScore: mean(days.flatMap(({ score }) => (score === null ? [] : [score]))),
    share: ratio({
      done: sum(results.map(({ done }) => done)),
      asked: sum(results.map(({ asked }) => asked)),
    }),
  };
}

function habitOf(tracker: Tracker, dates: readonly LocalDate[], today: LocalDate): MonthHabit {
  const kept = keptDays(tracker);
  const days = dates.map((date) => ({
    date,
    amount: amountOn(tracker, date),
    isKept: kept.includes(date),
    isToday: date === today,
    isFuture: date > today,
  }));
  const gaps = kept.flatMap((day, index) => {
    const previous = kept[index - 1];
    const missed = previous === undefined ? 0 : daysBetween(previous, day) - 1;
    return missed > 0 && dates.includes(day) ? [missed] : [];
  });
  return {
    tracker,
    days,
    share: ratio(resultOf(tracker, dates, today)),
    average:
      tracker.target.kind === 'check'
        ? null
        : mean(days.flatMap(({ amount }) => (amount === null ? [] : [amount]))),
    missedInARow: tracker.schedule.kind === 'daily' ? mean(gaps) : null,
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
  const month = new Set(dates);
  const entries = tracker.entries.filter((entry) => month.has(entry.date));
  return [...tracker.categories, { id: null, name: 'Other' }]
    .map(({ id, name }) => ({
      name,
      amount: sum(entries.filter((entry) => entry.categoryId === id).map((entry) => entry.amount)),
    }))
    .filter(({ amount }) => amount > 0)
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
