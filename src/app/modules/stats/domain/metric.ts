import { DayLog } from '@modules/today/domain/day-log';
import { Tracker } from '@modules/trackers/domain/tracker';
import { LocalDate } from '@shared/domain/local-date';

/** Something with a number for each day, which can be compared with the others. */
export interface Metric {
  readonly id: string;
  readonly name: string;
  readonly kind: 'score' | 'tick' | 'amount';
  readonly unit: string;
  /** One for each day, `null` when it isn't known. A tick is 1, and a day without one 0. */
  readonly values: readonly (number | null)[];
}

export const SCORE_ID = 'score';

export function scoreMetric(logs: readonly DayLog[], dates: readonly LocalDate[]): Metric {
  const scores = new Map(logs.map(({ date, score }) => [date, score]));
  return {
    id: SCORE_ID,
    name: 'Day score',
    kind: 'score',
    unit: '',
    values: dates.map((date) => scores.get(date) ?? null),
  };
}

/**
 * A day without an entry is zero for a tick or a habit of some days a week, because leaving it out
 * is normal. For an amount of every day it is unknown (ADR-014).
 */
export function trackerMetric(tracker: Tracker, dates: readonly LocalDate[]): Metric {
  const amounts = new Map<LocalDate, number>();
  for (const { date, amount } of tracker.entries) {
    amounts.set(date, (amounts.get(date) ?? 0) + amount);
  }
  const isTick = tracker.target.kind === 'check';
  const hasZeros = isTick || tracker.schedule.kind === 'weekly';
  const first = tracker.entries[0]?.date;
  const last = tracker.status === 'paused' ? tracker.entries.at(-1)?.date : undefined;
  const counts = (date: LocalDate) =>
    first !== undefined && date >= first && (last === undefined || date <= last);
  return {
    id: tracker.id,
    name: tracker.name,
    kind: isTick ? 'tick' : 'amount',
    unit: tracker.target.kind === 'check' ? '' : tracker.target.unit,
    values: dates.map((date) => amounts.get(date) ?? (hasZeros && counts(date) ? 0 : null)),
  };
}
