import { aDashboard, aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { addMonths, Month, monthOf, startOfMonth } from '@modules/month/domain/month';
import { Tracker } from '@modules/trackers/domain/tracker';
import { localDate } from '@shared/domain/local-date';

const TODAY = localDate('2026-12-30');
const DECEMBER = localDate('2026-12-01');
const NOVEMBER = localDate('2026-11-01');

function monthWith(tracker: Partial<Tracker>, first = DECEMBER): Month {
  return monthOf(aDashboard({ trackers: [aTracker(tracker)] }), first, TODAY);
}

describe('months', () => {
  it('should move across the end of a year', () => {
    expect(startOfMonth(TODAY)).toBe('2026-12-01');
    expect(addMonths(DECEMBER, 1)).toBe('2027-01-01');
    expect(addMonths(localDate('2027-01-01'), -1)).toBe('2026-12-01');
  });
});

describe('monthOf', () => {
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

  it('should average the logged days and how long a miss lasts', () => {
    const target = { kind: 'atLeast', amount: 10, unit: 'min', step: 5 } as const;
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
    // One day before 1 December, and three before the 5th.
    expect(habit?.missedInARow).toBe(2);
  });

  it('should add up the categories of this month, the largest first', () => {
    const [habit] = monthWith({
      target: { kind: 'atLeast', amount: 10, unit: 'min', step: 5 },
      categories: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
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
    ]);
  });

  it('should leave out a paused tracker without entries this month', () => {
    const entries = ticks(days('2026-11-30'));
    expect(monthWith({ status: 'paused', entries }).habits).toEqual([]);
    expect(monthWith({ status: 'paused', entries }, NOVEMBER).habits).toHaveLength(1);
  });

  it('should count good days and average the scores', () => {
    const dashboard = aDashboard({
      trackers: [aTracker({ entries: ticks(days('2026-12-01', '2026-12-02')) })],
      days: [
        { date: DECEMBER, score: 6, recap: '' },
        { date: TODAY, score: 7, recap: '' },
        { date: NOVEMBER, score: 1, recap: '' },
      ],
    });
    const month = monthOf(dashboard, DECEMBER, TODAY);
    expect(month.goodDays).toBe(2);
    expect(month.averageScore).toBe(6.5);
    expect(month.days).toHaveLength(31);
  });
});
