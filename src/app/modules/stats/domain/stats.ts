import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { DaysSummary, summariseDays } from '@modules/progress/domain/period-summary';
import { dayScorer } from '@modules/year/domain/year';
import { countRuns } from '@modules/trackers/domain/streak';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { hasData } from './connection';
import { Metric, scoreMetric, trackerMetric } from './metric';
import { smooth } from './statistics';
import { datesIn, StatsPeriod } from './stats-period';

/** How each value moves, without the ups and downs of single days. */
export interface Trends {
  /** How many days each point is the average of. */
  readonly window: number;
  readonly score: readonly (number | null)[];
  readonly shares: readonly (number | null)[];
  /** In the order of the summary. */
  readonly habits: readonly (readonly (number | null)[])[];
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
  /** From 0 to 1 for each day: how many of its habits were kept. */
  readonly shares: readonly (number | null)[];
  /** The same values, smoothed. */
  readonly trends: Trends;
  /** The most good days in a row. */
  readonly longestRun: number;
  /** The most days in a row that each habit was kept, by its id. Only for a habit of every day. */
  readonly runs: ReadonlyMap<string, number>;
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
    shares: sharesOn(dates),
    trends: {
      window,
      score: trendOf(scoreMetric(dashboard.days, longer).values),
      shares: trendOf(sharesOn(longer)),
      habits: summary.habits.map(({ tracker }) => trendOf(trackerMetric(tracker, longer).values)),
    },
    longestRun: longestRun(summary.goodDates),
    runs: new Map(
      summary.habits
        .filter(({ tracker }) => tracker.schedule.kind === 'daily')
        .map(({ tracker, days }) => [
          tracker.id,
          longestRun(days.filter(({ isKept }) => isKept).map(({ date }) => date)),
        ]),
    ),
  };
}

/** What can be compared, without what was never logged. */
export function metricsOf({ score, habits }: Stats): Metric[] {
  return [score, ...habits].filter(hasData);
}

function longestRun(days: readonly LocalDate[]): number {
  const last = days.at(-1);
  return last === undefined ? 0 : countRuns(days, last, 1).best;
}
