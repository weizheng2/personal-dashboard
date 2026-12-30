import { LocalDate, toUtcDate } from '@domain/local-date';
import { Streak } from '@domain/streak';

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
  return (day: LocalDate) => formatter.format(toUtcDate(day));
};

export const formatWeekday = format({ weekday: 'long' });
export const formatDayAndMonth = format({ day: 'numeric', month: 'long' });
export const formatShortDay = format({ weekday: 'short', day: 'numeric', month: 'short' });
export const formatMonth = format({ month: 'short' });

export function streakText(streak: Streak): string {
  return streak.current === 0 ? 'no streak yet' : `${streak.current}-${streak.unit} streak`;
}

export function countOf(amount: number, singular: string): string {
  return `${amount} ${singular}${amount === 1 ? '' : 's'}`;
}
