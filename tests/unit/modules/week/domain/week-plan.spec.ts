import { localDate } from '@shared/domain/local-date';
import { rateWeek, latestBalance, summariseBalance, UNRATED } from '@modules/week/domain/week-plan';

describe('weekly balance', () => {
  it('should average the rated areas and name the lowest', () => {
    expect(summariseBalance(UNRATED)).toBeNull();
    expect(summariseBalance({ ...UNRATED, health: 8, finance: 3, love: 4 })).toEqual({
      average: 5,
      lowest: 'finance',
    });
  });

  it('should keep the last rating until there is a newer one', () => {
    const [first, second] = [localDate('2026-12-21'), localDate('2026-12-28')];
    const rated = { ...UNRATED, career: 6 };
    const weeks = rateWeek(rateWeek([], second, UNRATED), first, rated);
    expect(latestBalance(weeks, second)).toEqual(rated);
  });
});
