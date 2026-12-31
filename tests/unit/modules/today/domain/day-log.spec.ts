import { localDate } from '@shared/domain/local-date';
import { changeLog, emptyDay } from '@modules/today/domain/day-log';

const TODAY = localDate('2026-12-30');
const YESTERDAY = localDate('2026-12-29');

describe('day logs', () => {
  it('should create the day on the first change and keep the rest of it on the next', () => {
    const logs = changeLog([], TODAY, { score: 7 });
    expect(logs).toEqual([{ ...emptyDay(TODAY), score: 7 }]);
    expect(changeLog(logs, TODAY, { recap: 'Good' })).toEqual([
      { date: TODAY, score: 7, recap: 'Good' },
    ]);
  });

  it('should keep the days in order', () => {
    const logs = changeLog(changeLog([], TODAY, { score: 7 }), YESTERDAY, { score: 5 });
    expect(logs.map((log) => log.date)).toEqual([YESTERDAY, TODAY]);
  });
});
