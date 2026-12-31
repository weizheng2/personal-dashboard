import { aDashboard, anEvent, aTracker, daysFrom, ticks } from '@tests/support/builders';
import { changePriority, emptyDay } from '@modules/today/domain/day-log';
import { localDate } from '@shared/domain/local-date';
import {
  daysLeftInYear,
  dayScorer,
  goodDayStreak,
  isGoodDay,
  yearOf,
} from '@modules/year/domain/year';

const TODAY = localDate('2026-12-30');
const YESTERDAY = localDate('2026-12-29');

describe('dayScorer', () => {
  it('should count trackers and written priorities, but not events', () => {
    const log = changePriority(emptyDay(TODAY), 0, { title: 'Call home', done: true });
    const dashboard = aDashboard({
      trackers: [aTracker()],
      days: [log],
      events: [anEvent({ date: TODAY })],
    });
    expect(dayScorer(dashboard, TODAY)(TODAY)).toEqual({ done: 1, total: 2 });
  });

  it('should not count a daily tracker before the first day it was logged', () => {
    const trackers = [
      aTracker({ entries: ticks(daysFrom('2026-12-01', '2026-12-30')) }),
      aTracker({ id: 'new', entries: ticks([TODAY]) }),
    ];
    const scoreOf = dayScorer(aDashboard({ trackers }), TODAY);
    expect(scoreOf(YESTERDAY)).toEqual({ done: 1, total: 1 });
  });

  it('should count a paused tracker until the last day it was logged', () => {
    const paused = aTracker({ status: 'paused', entries: ticks([YESTERDAY]) });
    const scoreOf = dayScorer(aDashboard({ trackers: [paused] }), TODAY);
    expect(scoreOf(YESTERDAY)).toEqual({ done: 1, total: 1 });
    expect(scoreOf(TODAY)).toEqual({ done: 0, total: 0 });
  });

  it('should count a weekly tracker only on the days it is done', () => {
    const weekly = aTracker({
      schedule: { kind: 'weekly', timesPerWeek: 3 },
      entries: ticks([YESTERDAY]),
    });
    const scoreOf = dayScorer(aDashboard({ trackers: [weekly] }), TODAY);
    expect(scoreOf(YESTERDAY)).toEqual({ done: 1, total: 1 });
    expect(scoreOf(TODAY)).toEqual({ done: 0, total: 0 });
  });
});

describe('good days', () => {
  it.each([
    [0, 0, false],
    [0, 1, false],
    [1, 2, true],
    [1, 3, false],
  ])('should judge %i of %i as %s', (done, total, expected) => {
    expect(isGoodDay({ done, total })).toBe(expected);
  });

  it('should keep the streak alive until today is over', () => {
    const tracker = aTracker({ entries: ticks(daysFrom('2026-12-20', '2026-12-29')) });
    expect(goodDayStreak(aDashboard({ trackers: [tracker] }), TODAY)).toBe(10);
    expect(goodDayStreak(aDashboard({ trackers: [tracker] }), localDate('2026-12-31'))).toBe(0);
  });
});

describe('yearOf', () => {
  it('should have every day of the year in its month and nothing in the future', () => {
    const tracker = aTracker({ entries: ticks(daysFrom('2026-12-28', '2026-12-30')) });
    const year = yearOf(aDashboard({ trackers: [tracker] }), 2026, TODAY);
    expect(year.months.map((month) => month.length)).toEqual([
      31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
    ]);
    expect(year.goodDays).toBe(3);
    expect(year.months[11]?.at(-1)).toMatchObject({
      date: '2026-12-31',
      isFuture: true,
      ratio: 0,
    });
    expect(yearOf(aDashboard(), 2028, TODAY).months[1]).toHaveLength(29);
  });

  it('should count the days left', () => {
    expect(daysLeftInYear(TODAY)).toBe(1);
    expect(daysLeftInYear(localDate('2027-01-01'))).toBe(364);
  });
});
