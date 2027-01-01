import { amountOn, keptDays, Target, Tracker } from './tracker';
import { LocalDate } from '@shared/domain/local-date';

export interface TrackerDay {
  readonly date: LocalDate;
  /** `null` when nothing was logged. */
  readonly amount: number | null;
  readonly isKept: boolean;
  /** From 0 for nothing logged to 4. Kept from 3 up. */
  readonly level: number;
  readonly isToday: boolean;
  readonly isFuture: boolean;
}

export function trackerDays(
  tracker: Tracker,
  dates: readonly LocalDate[],
  today: LocalDate,
): TrackerDay[] {
  const kept = new Set(keptDays(tracker));
  return dates.map((date) => ({
    date,
    amount: amountOn(tracker, date),
    level: levelOf(tracker.target, amountOn(tracker, date)),
    isKept: kept.has(date),
    isToday: date === today,
    isFuture: date > today,
  }));
}

/**
 * How a day went next to its target: 1 is far off, 2 is close, 3 is kept and 4 is well past it.
 * Under a limit, less is better.
 */
export function levelOf(target: Target, amount: number | null): number {
  if (amount === null) return 0;
  if (target.kind === 'check') return 4;
  if (target.kind === 'atLeast') {
    return 1 + [0.5, 1, 1.25].filter((share) => amount >= target.amount * share).length;
  }
  return 1 + [1.5, 1, 0.75].filter((share) => amount <= target.amount * share).length;
}
