import { PeriodHabit } from '@modules/progress/domain/period-summary';
import { daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { known, mean } from './statistics';

/** 1 for a day the habit was kept, 0 for one it wasn't, and `null` when it wasn't followed yet. */
export function keptValues({ tracker, days }: PeriodHabit): (number | null)[] {
  const first = tracker.entries[0]?.date;
  const last = tracker.status === 'paused' ? tracker.entries.at(-1)?.date : undefined;
  return days.map(({ date, isKept }) => {
    if (isKept) return 1;
    const counts = first !== undefined && date >= first && (last === undefined || date <= last);
    return counts ? 0 : null;
  });
}

/** The mean for each day of the week, from Monday. */
export function weekdayMeans(
  dates: readonly LocalDate[],
  values: readonly (number | null)[],
): (number | null)[] {
  const days: (number | null)[][] = Array.from({ length: 7 }, () => []);
  dates.forEach((date, index) => {
    days[daysBetween(startOfWeek(date), date)]?.push(values[index] ?? null);
  });
  return days.map((day) => mean(known(day)));
}

/** The place of the highest and the lowest, or `null` when they are all the same. */
export function extremes(
  values: readonly (number | null)[],
): { readonly best: number; readonly worst: number } | null {
  const all = known(values);
  const [high, low] = [Math.max(...all), Math.min(...all)];
  return all.length < 2 || high === low
    ? null
    : { best: values.indexOf(high), worst: values.indexOf(low) };
}
