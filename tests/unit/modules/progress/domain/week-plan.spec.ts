import { summariseBalance, UNRATED } from '@modules/progress/domain/week-plan';

describe('weekly balance', () => {
  it('should average the rated areas and name the lowest', () => {
    expect(summariseBalance(UNRATED)).toBeNull();
    expect(summariseBalance({ ...UNRATED, health: 8, finance: 3, love: 4 })).toEqual({
      average: 5,
      lowest: 'finance',
    });
  });
});
