import { amountOn, keptDays, Tracker } from './tracker';
import { LocalDate } from '@shared/domain/local-date';

export interface TrackerDay {
  readonly date: LocalDate;
  /** `null` when nothing was logged. */
  readonly amount: number | null;
  readonly isKept: boolean;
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
    isKept: kept.has(date),
    isToday: date === today,
    isFuture: date > today,
  }));
}
