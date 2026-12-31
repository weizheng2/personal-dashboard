import { addDays, daysBetween, localDate, LocalDate, startOfWeek } from './local-date';

export const PERIOD_KINDS = ['week', 'month', 'year'] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

/** The first day of the week, month or year that contains the day. */
export function startOf(kind: PeriodKind, day: LocalDate): LocalDate {
  if (kind === 'week') return startOfWeek(day);
  return localDate(kind === 'month' ? `${day.slice(0, 7)}-01` : `${day.slice(0, 4)}-01-01`);
}

/** Expects the first day of a period, and returns that of another one. */
export function shiftPeriod(kind: PeriodKind, first: LocalDate, amount: number): LocalDate {
  if (kind === 'week') return addDays(first, amount * 7);
  const months = kind === 'month' ? amount : amount * 12;
  const index = Number(first.slice(0, 4)) * 12 + Number(first.slice(5, 7)) - 1 + months;
  const [year, month] = [Math.floor(index / 12), (index % 12) + 1];
  return localDate(`${year}-${String(month).padStart(2, '0')}-01`);
}

export function daysOf(kind: PeriodKind, first: LocalDate): LocalDate[] {
  const length = daysBetween(first, shiftPeriod(kind, first, 1));
  return Array.from({ length }, (_, index) => addDays(first, index));
}
