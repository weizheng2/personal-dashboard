import { aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { scheduleOf } from '@modules/trackers/domain/tracker';
import { localDate } from '@shared/domain/local-date';
import { missedDays, streakOf } from '@modules/trackers/domain/streak';

const today = localDate('2026-12-30'); // Wednesday, in the week of Monday 28 December

describe('streakOf', () => {
  describe('daily trackers', () => {
    const daily = (...completed: string[]) => aTracker({ entries: ticks(days(...completed)) });

    it('should be zero without completed days', () => {
      expect(streakOf(daily(), today)).toEqual({ current: 0, best: 0, unit: 'day' });
    });

    it('should count today once it is done', () => {
      const tracker = daily('2026-12-28', '2026-12-29', '2026-12-30');
      expect(streakOf(tracker, today).current).toBe(3);
    });

    it('should stay alive while today is not done yet', () => {
      expect(streakOf(daily('2026-12-28', '2026-12-29'), today).current).toBe(2);
    });

    it('should go on after one missed day, and count only the days that were done', () => {
      expect(streakOf(daily('2026-12-25', '2026-12-27', '2026-12-28'), today).current).toBe(3);
    });

    it('should end when two days in a row were missed', () => {
      expect(streakOf(daily('2026-12-26', '2026-12-27'), today)).toMatchObject({
        current: 0,
        best: 2,
      });
    });

    it('should count the days missed since the last one, until today is done', () => {
      expect(missedDays(daily('2026-12-28'), today)).toBe(1);
      expect(missedDays(daily('2026-12-25'), today)).toBe(4);
      expect(missedDays(daily('2026-12-28', '2026-12-30'), today)).toBe(0);
      expect(missedDays(daily('2026-12-29'), today)).toBe(0);
      expect(missedDays(daily(), today)).toBe(0);
    });

    it('should restart after a gap and keep the best run', () => {
      const tracker = aTracker({
        entries: ticks([
          ...daysFrom('2026-12-10', '2026-12-14'),
          ...days('2026-12-29', '2026-12-30'),
        ]),
      });
      expect(streakOf(tracker, today)).toMatchObject({ current: 2, best: 5 });
    });

    it('should continue across a new year, a leap day and clock changes', () => {
      const tracker = aTracker({ entries: ticks(daysFrom('2027-12-30', '2028-04-02')) });
      expect(streakOf(tracker, localDate('2028-04-02')).current).toBe(95);
    });

    it('should ignore unordered and future days', () => {
      const tracker = daily('2026-12-30', '2026-12-29', '2026-12-31');
      expect(streakOf(tracker, today)).toMatchObject({ current: 2, best: 2 });
    });
  });

  describe('weekly trackers', () => {
    const twiceAWeek = (...completed: string[]) =>
      aTracker({ schedule: scheduleOf(2), entries: ticks(days(...completed)) });

    it('should count weeks in a row that reach the target', () => {
      const tracker = twiceAWeek('2026-12-14', '2026-12-20', '2026-12-21', '2026-12-27');
      expect(streakOf(tracker, today)).toEqual({ current: 2, best: 2, unit: 'week' });
    });

    it('should count the current week as soon as it reaches the target', () => {
      const tracker = twiceAWeek('2026-12-21', '2026-12-22', '2026-12-28', '2026-12-30');
      expect(streakOf(tracker, today).current).toBe(2);
    });

    it('should stay alive while the current week is below the target', () => {
      expect(streakOf(twiceAWeek('2026-12-21', '2026-12-22', '2026-12-28'), today).current).toBe(1);
    });

    it('should have no missed days, as a week has free ones', () => {
      expect(missedDays(twiceAWeek('2026-12-22'), today)).toBe(0);
    });

    it('should end when last week missed the target', () => {
      const tracker = twiceAWeek('2026-12-14', '2026-12-15', '2026-12-21');
      expect(streakOf(tracker, today)).toMatchObject({ current: 0, best: 1 });
    });

    it('should not carry extra days over to another week', () => {
      const tracker = twiceAWeek('2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21');
      expect(streakOf(tracker, today)).toMatchObject({ current: 0, best: 1 });
    });

    it('should treat a week across two years as one week', () => {
      const tracker = twiceAWeek('2026-12-31', '2027-01-01');
      expect(streakOf(tracker, localDate('2027-01-04')).current).toBe(1);
    });
  });
});
