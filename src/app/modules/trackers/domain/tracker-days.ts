import { amountOn, keptDays, Target, Tracker } from './tracker';
import { LocalDate } from '@shared/domain/local-date';

export interface TrackerDay {
  readonly date: LocalDate;
  /** `null` when nothing was logged. */
  readonly amount: number | null;
  readonly isKept: boolean;
  /** From 0 for nothing logged to 6. Kept from 4 up. */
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

/** How strong a day is next to its target. Under a limit, less is stronger. */
export function levelOf(target: Target, amount: number | null): number {
  if (amount === null) return 0;
  if (target.kind === 'check') return 6;
  const ratio = target.amount === 0 ? (amount === 0 ? 0 : Infinity) : amount / target.amount;
  if (target.kind === 'atLeast')
    return 1 + [0.4, 0.75, 1, 1.25, 1.75].filter((at) => ratio >= at).length;
  return 1 + [0.5, 0.8, 1, 1.25, 1.6].filter((at) => ratio <= at).length;
}
