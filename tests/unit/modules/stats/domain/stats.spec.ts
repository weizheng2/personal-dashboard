import { pointsOf, statsOver } from '@modules/stats/domain/stats';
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
    expect(stats.summary.habits[0]?.streak).toMatchObject({ best: 21, unit: 'day' });
  });

  it('should start a trend from the days before', () => {
    const entries = ticks(daysFrom('2026-11-25', '2026-12-01'));
    const { trends } = statsOver(
      aDashboard({ trackers: [aTracker({ entries })] }),
      FOUR_WEEKS,
      TODAY,
    );
    expect(trends.window).toBe(7);
    expect(trends.shares[0]).toBeCloseTo(6 / 7);
    expect(trends.shares[6]).toBe(0);
    expect(trends.score).toHaveLength(28);
  });

  it('should draw each day as it was logged, and at zero when it was not', () => {
    const dates = [
      ...daysFrom('2026-12-04', '2026-12-08'),
      ...daysFrom('2026-12-10', '2026-12-12'),
    ];
    const sleep = aTracker({
      target: { kind: 'atLeast', amount: 7, unit: 'hours', steps: [1] },
      entries: dates.map((date) => ({ date, categoryId: null, amount: 7 })),
    });
    const { dates: shown, amounts } = statsOver(
      aDashboard({ trackers: [sleep] }),
      FOUR_WEEKS,
      TODAY,
    );
    const on = (date: string) => amounts[0]?.[shown.findIndex((day) => day === date)];
    expect(on('2026-12-08')).toBe(7);
    expect(on('2026-12-03')).toBeNull();
    expect(on('2026-12-09')).toBe(0);
    expect(on('2026-12-10')).toBe(7);
    expect(on('2026-12-20')).toBe(0);
  });

  it('should have a point for each 7 days of a year, with the missed days as zero', () => {
    const year: StatsPeriod = { ...FOUR_WEEKS, kind: 'year', last: localDate('2026-12-17') };
    const entries = daysFrom('2026-12-04', '2026-12-09').map((date) => ({
      date,
      categoryId: null,
      amount: 9,
    }));
    const reading = aTracker({
      target: { kind: 'atLeast', amount: 7, unit: 'min', steps: [1] },
      entries,
    });
    const stats = statsOver(aDashboard({ trackers: [reading] }), year, TODAY);
    expect(pointsOf(stats, stats.amounts[0] ?? [])).toEqual([
      { first: '2026-12-02', last: '2026-12-08', value: 9 },
      { first: '2026-12-09', last: '2026-12-17', value: 1 },
    ]);
  });

  it('should have nothing to say without data', () => {
    const stats = statsOver(aDashboard(), FOUR_WEEKS, TODAY);
    expect(stats.summary.share).toBeNull();
    expect(stats.shares.every((share) => share === null)).toBe(true);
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
