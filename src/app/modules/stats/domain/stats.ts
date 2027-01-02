import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { DaysSummary, summariseDays } from '@modules/progress/domain/period-summary';
import { dayScorer } from '@modules/year/domain/year';
import { Tracker } from '@modules/trackers/domain/tracker';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { hasData } from './connection';
import { Metric, scoreMetric, trackerMetric } from './metric';
import { known, mean, smooth } from './statistics';
import { datesIn, StatsPeriod } from './stats-period';

/** How each value moves, without the ups and downs of single days. */
export interface Trends {
  /** How many days each point is the average of. */
  readonly window: number;
  readonly score: readonly (number | null)[];
  readonly shares: readonly (number | null)[];
}

export interface Stats {
  readonly period: StatsPeriod;
  readonly dates: readonly LocalDate[];
  readonly summary: DaysSummary;
  /** The days before, to compare with. */
  readonly previous: DaysSummary;
  readonly score: Metric;
  /** In the order of the summary. */
  readonly habits: readonly Metric[];
  /** What to draw for each of the habits: a day without an entry is zero (ADR-021). */
  readonly amounts: readonly (readonly (number | null)[])[];
  /** From 0 to 1 for each day: how many of its habits were kept. */
  readonly shares: readonly (number | null)[];
  /** The score and the shares, smoothed. */
  readonly trends: Trends;
}

export function statsOver(dashboard: Dashboard, period: StatsPeriod, today: LocalDate): Stats {
  const dates = datesIn(period);
  const scoreOf = dayScorer(dashboard, today);
  const sharesOn = (days: readonly LocalDate[]) =>
    days.map((date) => {
      const { done, total } = scoreOf(date);
      return total === 0 ? null : done / total;
    });
  const summary = summariseDays(dashboard, dates, today);
  const window = period.kind === 'year' ? 28 : 7;
  // The days before let the first points be averages too.
  const longer = datesIn({ first: addDays(period.first, -window), last: period.last });
  const trendOf = (values: readonly (number | null)[]) => smooth(values, window).slice(window);
  return {
    period,
    dates,
    summary,
    previous: summariseDays(dashboard, datesIn(period.previous), today),
    score: scoreMetric(dashboard.days, dates),
    habits: summary.habits.map(({ tracker }) => trackerMetric(tracker, dates)),
    amounts: summary.habits.map(({ tracker }) => amountsOn(tracker, dates)),
    shares: sharesOn(dates),
    trends: {
      window,
      score: trendOf(scoreMetric(dashboard.days, longer).values),
      shares: trendOf(sharesOn(longer)),
    },
  };
}

/** Nothing before the first entry, nor after the last one of a paused habit. */
function amountsOn(tracker: Tracker, dates: readonly LocalDate[]): (number | null)[] {
  const { values } = trackerMetric(tracker, dates);
  const first = tracker.entries[0]?.date;
  const last = tracker.status === 'paused' ? tracker.entries.at(-1)?.date : dates.at(-1);
  return dates.map((date, index) =>
    first && last && date >= first && date <= last ? (values[index] ?? 0) : null,
  );
}

export interface AmountPoint {
  readonly first: LocalDate;
  readonly last: LocalDate;
  readonly value: number | null;
}

/** A point for each day, or for each 7 days of a year, as 365 of them can't be told apart. */
export function pointsOf(
  { period, dates }: Stats,
  amounts: readonly (number | null)[],
): AmountPoint[] {
  const size = period.kind === 'year' ? 7 : 1;
  // The days left over belong to the last point.
  const count = Math.max(1, Math.floor(dates.length / size));
  return Array.from({ length: count }, (_, index) => {
    const start = index * size;
    const end = index === count - 1 ? dates.length : start + size;
    return { dates: dates.slice(start, end), value: mean(known(amounts.slice(start, end))) };
  }).flatMap(({ dates, value }) => {
    const [first] = dates;
    const last = dates.at(-1);
    return first && last ? [{ first, last, value }] : [];
  });
}

/** What can be compared, without what was never logged. */
export function metricsOf({ score, habits }: Stats): Metric[] {
  return [score, ...habits].filter(hasData);
}
