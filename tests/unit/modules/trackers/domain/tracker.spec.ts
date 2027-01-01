import { aTracker, days, ticks } from '@tests/support/builders';
import {
  amountOn,
  changeTracker,
  isDueOn,
  isKeptOn,
  isOpenOn,
  keptDays,
  scheduleOf,
  setAmount,
  Target,
  toggleDay,
  weekProgress,
} from '@modules/trackers/domain/tracker';
import { levelOf, trackerDays } from '@modules/trackers/domain/tracker-days';
import { localDate } from '@shared/domain/local-date';

const today = localDate('2026-12-30');
const yesterday = localDate('2026-12-29');
const measured = (kind: 'atLeast' | 'atMost', amount: number): Target => ({
  kind,
  amount,
  unit: 'min',
  steps: [5],
});

describe('Tracker', () => {
  it('should treat seven times a week as daily', () => {
    expect(scheduleOf(7)).toEqual({ kind: 'daily' });
    expect(scheduleOf(4)).toEqual({ kind: 'weekly', timesPerWeek: 4 });
    for (const times of [0, 8, 2.5]) expect(() => scheduleOf(times)).toThrow();
  });

  it('should toggle a day on and off, in order, but not a future one', () => {
    const tracker = aTracker({ entries: ticks([today]) });
    const added = toggleDay(tracker, localDate('2026-12-01'), today);
    expect(keptDays(added)).toEqual(['2026-12-01', '2026-12-30']);
    expect(keptDays(toggleDay(added, today, today))).toEqual(['2026-12-01']);
    expect(toggleDay(tracker, localDate('2026-12-31'), today)).toBe(tracker);
  });

  it('should reach a minimum with all categories together', () => {
    const categories = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ];
    const tracker = aTracker({ target: measured('atLeast', 25), categories });
    const some = setAmount(tracker, today, 'a', 15, today);
    expect(isKeptOn(some, today)).toBe(false);
    const enough = setAmount(some, today, 'b', 10, today);
    expect(amountOn(enough, today)).toBe(25);
    expect(isKeptOn(enough, today)).toBe(true);
  });

  it('should stay under a limit only when something was logged, even zero', () => {
    const tracker = aTracker({ target: measured('atMost', 180) });
    expect(isKeptOn(tracker, today)).toBe(false);
    const none = setAmount(tracker, today, null, 0, today);
    expect(isKeptOn(none, today)).toBe(true);
    expect(isKeptOn(setAmount(none, today, null, 181, today), today)).toBe(false);
    expect(setAmount(none, today, null, null, today).entries).toEqual([]);
  });

  it('should not store zero for a minimum, nor lose cents', () => {
    const tracker = aTracker({ target: measured('atLeast', 1) });
    expect(setAmount(tracker, today, null, 0, today).entries).toEqual([]);
    expect(amountOn(setAmount(tracker, today, null, 0.1 + 0.2, today), today)).toBe(0.3);
  });

  it('should keep what was logged for a category that is removed', () => {
    const tracker = aTracker({
      target: measured('atLeast', 20),
      categories: [{ id: 'a', name: 'A' }],
      entries: [
        { date: yesterday, categoryId: 'a', amount: 15 },
        { date: yesterday, categoryId: null, amount: 5 },
      ],
    });
    const changed = changeTracker(tracker, { ...tracker, categories: [] });
    expect(changed.entries).toEqual([{ date: yesterday, categoryId: null, amount: 20 }]);
  });

  it('should not turn logged ticks into amounts', () => {
    const tracker = aTracker({ entries: ticks([today]) });
    const target = measured('atLeast', 20);
    expect(changeTracker(tracker, { ...tracker, target }).target).toEqual({ kind: 'check' });
    expect(changeTracker(aTracker(), { ...tracker, target }).target).toEqual(target);
  });

  it('should stop asking for a weekly tracker once the week is reached', () => {
    const schedule = scheduleOf(1);
    expect(isOpenOn(aTracker({ schedule }), today)).toBe(true);
    const reached = aTracker({ schedule, entries: ticks([yesterday]) });
    expect(isDueOn(reached, today)).toBe(false);
    expect(isDueOn(reached, yesterday)).toBe(true);
  });

  it('should have nothing left to do about a limit once it is logged', () => {
    const tracker = aTracker({ target: measured('atMost', 60) });
    expect(isOpenOn(tracker, today)).toBe(true);
    const over = setAmount(tracker, today, null, 90, today);
    expect(isOpenOn(over, today)).toBe(false);
    expect(isDueOn(over, today)).toBe(true);
  });

  it('should count only the current week in its progress', () => {
    const entries = ticks(days('2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'));
    const tracker = aTracker({ schedule: scheduleOf(3), entries });
    expect(weekProgress(tracker, today)).toEqual({ done: 2, target: 3 });
  });
});

describe('levelOf', () => {
  const target = (kind: 'atLeast' | 'atMost', amount: number) =>
    ({ kind, amount, unit: 'hours', steps: [1] }) as const;

  it.each([
    [target('atLeast', 10), [null, 1, 5, 9, 10, 12, 13], [0, 1, 2, 2, 3, 3, 4]],
    [target('atMost', 10), [null, 20, 15, 11, 10, 8, 7, 0], [0, 1, 2, 2, 3, 3, 4, 4]],
    [target('atMost', 0), [0, 1], [4, 1]],
    [{ kind: 'check' } as const, [null, 1], [0, 4]],
  ])('should be stronger the better a day went', (goal, amounts, levels) => {
    expect(amounts.map((amount) => levelOf(goal, amount))).toEqual(levels);
  });
});

describe('trackerDays', () => {
  it('should tell a kept day from one without an entry and one still to come', () => {
    const dates = [yesterday, today, localDate('2026-12-31')];
    const tracker = aTracker({ entries: ticks([yesterday]) });
    expect(trackerDays(tracker, dates, today)).toEqual([
      { date: yesterday, amount: 1, level: 4, isKept: true, isToday: false, isFuture: false },
      { date: today, amount: null, level: 0, isKept: false, isToday: true, isFuture: false },
      { date: '2026-12-31', amount: null, level: 0, isKept: false, isToday: false, isFuture: true },
    ]);
  });
});
