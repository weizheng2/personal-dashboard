import { addDays, daysBetween, LocalDate, toUtcDate } from '../domain/local-date';
import { PeriodKind } from '../domain/period';

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
  return (day: LocalDate) => formatter.format(toUtcDate(day));
};

export const formatWeekday = format({ weekday: 'long' });
export const formatShortWeekday = format({ weekday: 'short' });
export const formatDayAndMonth = format({ day: 'numeric', month: 'long' });
export const formatShortDay = format({ weekday: 'short', day: 'numeric', month: 'short' });
export const formatShortDate = format({ day: 'numeric', month: 'short' });
export const formatMonth = format({ month: 'short' });
export const formatLongMonth = format({ month: 'long' });

/** "28 Dec to 3 Jan", "December" or "2026", from the first day. */
export function formatPeriod(kind: PeriodKind, first: LocalDate): string {
  if (kind === 'year') return first.slice(0, 4);
  if (kind === 'month') return formatLongMonth(first);
  return `${formatShortDate(first)} to ${formatShortDate(addDays(first, 6))}`;
}

export function countOf(amount: number, singular: string): string {
  return `${amount} ${singular}${amount === 1 ? '' : 's'}`;
}

export function roundTo(value: number, decimals: number): number {
  return Number(value.toFixed(decimals));
}

/** "82%", from a share between 0 and 1. */
export function formatPercent(share: number | null): string {
  return share === null ? '–' : `${Math.round(share * 100)}%`;
}

/** `17:05`, from minutes since midnight. */
export function formatTime(minute: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minute / 60) % 24)}:${pad(minute % 60)}`;
}

/** "Today", "Friday" within the coming week, or "12 Jun". */
export function formatNearDay(day: LocalDate, today: LocalDate): string {
  const distance = daysBetween(today, day);
  if (distance === 0) return 'Today';
  if (distance === 1) return 'Tomorrow';
  if (distance === -1) return 'Yesterday';
  if (distance > 1 && distance < 7) return formatWeekday(day);
  const date = formatShortDate(day);
  return day.slice(0, 4) === today.slice(0, 4) ? date : `${date} ${day.slice(0, 4)}`;
}
