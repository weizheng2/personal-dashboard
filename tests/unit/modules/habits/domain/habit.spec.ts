import { aHabit, days } from '@tests/support/builders';
import { scheduleOf, toggleDay, weekProgress } from '@modules/habits/domain/habit';
import { habitGrid } from '@modules/habits/domain/habit-grid';
import { localDate } from '@shared/domain/local-date';

const today = localDate('2026-12-30');

describe('Habit', () => {
  it('should treat seven times a week as daily', () => {
    expect(scheduleOf(7)).toEqual({ kind: 'daily' });
    expect(scheduleOf(4)).toEqual({ kind: 'weekly', timesPerWeek: 4 });
    for (const times of [0, 8, 2.5]) expect(() => scheduleOf(times)).toThrow();
  });

  it('should toggle a day on and off, in order', () => {
    const habit = aHabit({ completedDays: days('2026-12-30') });
    const added = toggleDay(habit, localDate('2026-12-01'), today);
    expect(added.completedDays).toEqual(['2026-12-01', '2026-12-30']);
    expect(toggleDay(added, today, today).completedDays).toEqual(['2026-12-01']);
  });

  it('should not complete a future day', () => {
    expect(toggleDay(aHabit(), localDate('2026-12-31'), today).completedDays).toEqual([]);
  });

  it('should count only the current week in its progress', () => {
    const completedDays = days('2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04');
    const habit = aHabit({ schedule: scheduleOf(3), completedDays });
    expect(weekProgress(habit, today)).toEqual({ done: 2, target: 3 });
  });
});

describe('habitGrid', () => {
  it('should cover twelve whole weeks ending with the current one', () => {
    const grid = habitGrid(aHabit({ completedDays: days('2026-10-12') }), today);
    expect(grid).toHaveLength(12);
    expect(grid[0]?.monday).toBe('2026-10-12');
    expect(grid[0]?.days[0]?.done).toBe(true);
    expect(grid[11]?.days.map((day) => day.date)).toEqual(
      days(
        '2026-12-28',
        '2026-12-29',
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02',
        '2027-01-03',
      ),
    );
  });

  it('should mark today and the days after it', () => {
    const week = habitGrid(aHabit(), today)[11];
    expect(week?.days.findIndex((day) => day.isToday)).toBe(2);
    expect(week?.days.filter((day) => day.isFuture)).toHaveLength(4);
  });
});
