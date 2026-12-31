import { localDate } from '@shared/domain/local-date';
import { averageBalance, summariseBalance, UNRATED } from '@modules/progress/domain/week-plan';

describe('weekly balance', () => {
  it('should average the rated areas and name the lowest', () => {
    expect(summariseBalance(UNRATED)).toBeNull();
    expect(summariseBalance({ ...UNRATED, health: 8, finance: 3, love: 4 })).toEqual({
      average: 5,
      lowest: 'finance',
    });
  });

  it('should average each area over the weeks that rated it', () => {
    const weeks = [
      { monday: localDate('2026-12-07'), balance: { ...UNRATED, health: 8, love: 4 } },
      { monday: localDate('2026-12-14'), balance: { ...UNRATED, health: 5 } },
    ];
    expect(averageBalance(weeks)).toEqual({ ...UNRATED, health: 6.5, love: 4 });
  });
});
