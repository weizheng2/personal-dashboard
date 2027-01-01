import { aDashboard, aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { PeriodSummary, summarisePeriod } from '@modules/progress/domain/period-summary';
import { Tracker } from '@modules/trackers/domain/tracker';
import { localDate } from '@shared/domain/local-date';

const TODAY = localDate('2026-12-30');
const DECEMBER = localDate('2026-12-01');
const NOVEMBER = localDate('2026-11-01');

function monthWith(tracker: Partial<Tracker>, first = DECEMBER): PeriodSummary {
  return summarisePeriod(aDashboard({ trackers: [aTracker(tracker)] }), 'month', first, TODAY);
}

describe('summarisePeriod', () => {
  it('should count what is kept from the first day logged, and today only once it is kept', () => {
    const entries = ticks(daysFrom('2026-12-20', '2026-12-26'));
    expect(monthWith({ entries }).habits[0]?.share).toBe(0.7);
    const withToday = ticks([...daysFrom('2026-12-20', '2026-12-26'), TODAY]);
    expect(monthWith({ entries: withToday }).habits[0]?.share).toBeCloseTo(8 / 11);
    expect(monthWith({ entries }, NOVEMBER).habits[0]?.share).toBeNull();
  });

  it('should ask a weekly tracker for its times a week and no more', () => {
    const schedule = { kind: 'weekly', timesPerWeek: 3 } as const;
    const entries = ticks(days('2026-11-02', '2026-11-03', '2026-11-04'));
    const share = monthWith({ schedule, entries }, NOVEMBER).habits[0]?.share;
    expect(share).toBeCloseTo(3 / ((29 * 3) / 7));
    const all = ticks(daysFrom('2026-11-01', '2026-11-30'));
    expect(monthWith({ schedule, entries: all }, NOVEMBER).share).toBe(1);
  });

  it('should average the logged days and find the best streak', () => {
    const target = { kind: 'atLeast', amount: 10, unit: 'min', steps: [5] } as const;
    const amounts: [string, number][] = [
      ['2026-11-29', 10],
      ['2026-12-01', 20],
      ['2026-12-02', 6],
      ['2026-12-05', 10],
    ];
    const entries = amounts.map(([date, amount]) => ({
      date: localDate(date),
      categoryId: null,
      amount,
    }));
    const [habit] = monthWith({ target, entries }).habits;
    expect(habit?.average).toBe(12);
    expect(habit?.streak).toMatchObject({ best: 1, unit: 'day' });
    const all = ticks([
      ...daysFrom('2026-11-20', '2026-12-04'),
      ...daysFrom('2026-12-10', '2026-12-12'),
    ]);
    // Only the four days of this month.
    expect(monthWith({ entries: all }).habits[0]?.streak.best).toBe(4);
  });

  it('should add up the categories of this month, the largest first', () => {
    const [habit] = monthWith({
      target: { kind: 'atLeast', amount: 10, unit: 'min', steps: [5] },
      categories: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
      ],
      entries: [
        { date: localDate('2026-11-30'), categoryId: 'a', amount: 500 },
        { date: localDate('2026-12-01'), categoryId: 'a', amount: 10 },
        { date: localDate('2026-12-02'), categoryId: null, amount: 5 },
        { date: localDate('2026-12-02'), categoryId: 'b', amount: 30 },
      ],
    }).habits;
    expect(habit?.categories).toEqual([
      { name: 'B', amount: 30 },
      { name: 'A', amount: 10 },
      { name: 'Other', amount: 5 },
      { name: 'C', amount: 0 },
    ]);
  });

  it('should leave out a paused tracker without entries this month', () => {
    const entries = ticks(days('2026-11-30'));
    expect(monthWith({ status: 'paused', entries }).habits).toEqual([]);
    expect(monthWith({ status: 'paused', entries }, NOVEMBER).habits).toHaveLength(1);
  });

  it('should average the scores', () => {
    const dashboard = aDashboard({
      trackers: [aTracker({ entries: ticks(days('2026-12-01', '2026-12-02')) })],
      days: [
        { date: DECEMBER, score: 6, recap: '' },
        { date: TODAY, score: 7, recap: '' },
        { date: NOVEMBER, score: 1, recap: '' },
      ],
    });
    const month = summarisePeriod(dashboard, 'month', DECEMBER, TODAY);
    expect(month.averageScore).toBe(6.5);
    expect(month.days).toHaveLength(31);
  });
});
