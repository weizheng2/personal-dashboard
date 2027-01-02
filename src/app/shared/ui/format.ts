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

export interface Change {
  readonly text: string;
  /** The classes that show it. */
  readonly look: 'tag good' | 'tag bad' | 'muted';
}

/** How more of something good looks, or less of it. */
export function lookOf(change: number): Change['look'] {
  if (change === 0) return 'muted';
  return change > 0 ? 'tag good' : 'tag bad';
}

/** The difference between two shares in points, such as "+6%". */
export function changeInPoints(share: number | null, last: number | null): Change | null {
  if (share === null || last === null) return null;
  const points = Math.round(share * 100) - Math.round(last * 100);
  if (points === 0) return null;
  return { text: `${points > 0 ? '+' : '−'}${Math.abs(points)}%`, look: lookOf(points) };
}

/** The difference between two scores as they are shown, such as "−0.4". */
export function changeInScore(score: number | null, last: number | null): Change | null {
  if (score === null || last === null) return null;
  const change = roundTo(roundTo(score, 1) - roundTo(last, 1), 1);
  if (change === 0) return null;
  return { text: `${change > 0 ? '+' : '−'}${Math.abs(change)}`, look: lookOf(change) };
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
