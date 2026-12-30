import { localDate } from '../dates/local-date';
import { changeWeek, latestBalance, summariseBalance, UNRATED } from './week-plan';

describe('weekly balance', () => {
  it('should average the rated areas and name the lowest', () => {
    expect(summariseBalance(UNRATED)).toBeNull();
    expect(summariseBalance({ ...UNRATED, health: 8, money: 3, fun: 4 })).toEqual({
      average: 5,
      lowest: 'money',
    });
  });

  it('should keep the last rating until there is a newer one', () => {
    const [first, second] = [localDate('2026-12-21'), localDate('2026-12-28')];
    const rated = { ...UNRATED, work: 6 };
    const weeks = changeWeek(changeWeek([], second, { focus: 'Rest' }), first, { balance: rated });
    expect(latestBalance(weeks, second)).toEqual(rated);
  });
});
