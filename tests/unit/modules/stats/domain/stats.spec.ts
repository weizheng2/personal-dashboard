import { statsOver } from '@modules/stats/domain/stats';
import { areaTrends } from '@modules/stats/domain/area-trend';
import { extremes, keptValues, weekdayMeans } from '@modules/stats/domain/weekday';
import { UNRATED } from '@modules/progress/domain/week-plan';
import { StatsPeriod } from '@modules/stats/domain/stats-period';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, aTracker, daysFrom, ticks } from '@tests/support/builders';

/** A Wednesday. */
const TODAY = localDate('2026-12-30');
const FOUR_WEEKS: StatsPeriod = {
  kind: 'month',
  first: localDate('2026-12-02'),
  last: localDate('2026-12-29'),
  previous: { first: localDate('2026-11-04'), last: localDate('2026-12-01') },
  isPartial: false,
};

describe('statsOver', () => {
  it('should cover whole weeks up to yesterday and compare them with the ones before', () => {
    const entries = ticks([
      ...daysFrom('2026-11-04', '2026-11-17'),
      ...daysFrom('2026-12-02', '2026-12-22'),
      TODAY,
    ]);
    const stats = statsOver(aDashboard({ trackers: [aTracker({ entries })] }), FOUR_WEEKS, TODAY);
    expect([stats.dates[0], stats.dates.at(-1)]).toEqual(['2026-12-02', '2026-12-29']);
    expect(stats.summary.share).toBe(0.75);
    expect(stats.previous.share).toBe(0.5);
    expect(stats.longestRun).toBe(21);
    expect(stats.runs.get('tracker-1')).toBe(21);
  });

  it('should start a trend from the days before', () => {
    const entries = ticks(daysFrom('2026-11-25', '2026-12-01'));
    const { trends } = statsOver(
      aDashboard({ trackers: [aTracker({ entries })] }),
      FOUR_WEEKS,
      TODAY,
    );
    expect(trends.window).toBe(7);
    expect(trends.habits[0]?.[0]).toBeCloseTo(6 / 7);
    expect(trends.habits[0]?.[6]).toBe(0);
    expect(trends.score).toHaveLength(28);
  });

  it('should have nothing to say without data', () => {
    const stats = statsOver(aDashboard(), FOUR_WEEKS, TODAY);
    expect(stats.summary.share).toBeNull();
    expect(stats.shares.every((share) => share === null)).toBe(true);
    expect(stats.longestRun).toBe(0);
  });
});

describe('weekdayMeans', () => {
  it('should start on Monday and leave out the days before the habit', () => {
    const entries = ticks(daysFrom('2026-12-21', '2026-12-25'));
    const { dates, summary } = statsOver(
      aDashboard({ trackers: [aTracker({ entries })] }),
      FOUR_WEEKS,
      TODAY,
    );
    const [habit] = summary.habits;
    if (!habit) throw new Error('The habit is missing');
    const means = weekdayMeans(dates, keptValues(habit));
    expect(means).toEqual([0.5, 0.5, 1, 1, 1, 0, 0]);
    expect(extremes(means)).toEqual({ best: 2, worst: 5 });
    expect(extremes([0.5, null, 0.5])).toBeNull();
  });
});

describe('areaTrends', () => {
  it('should follow each area over the weeks that are over', () => {
    const week = (monday: string, health: number) => ({
      monday: localDate(monday),
      balance: { ...UNRATED, health },
    });
    const weeks = [week('2026-12-07', 4), week('2026-12-21', 8), week('2026-12-28', 1)];
    const { mondays, areas } = areaTrends(weeks, {
      first: localDate('2026-12-16'),
      last: localDate('2026-12-29'),
      previous: { first: localDate('2026-12-02'), last: localDate('2026-12-15') },
    });
    expect(mondays).toEqual(['2026-12-14', '2026-12-21']);
    expect(areas.find(({ area }) => area === 'health')).toMatchObject({
      ratings: [null, 8],
      average: 8,
      previous: 4,
      happiness: null,
    });
  });
});
