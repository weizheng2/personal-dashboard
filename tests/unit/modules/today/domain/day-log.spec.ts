import { localDate } from '@shared/domain/local-date';
import { addTo, changeLog, changePriority, emptyDay } from '@modules/today/domain/day-log';

const TODAY = localDate('2026-12-30');

describe('day logs', () => {
  it('should create the day on the first change and stay within limits', () => {
    const logs = changeLog([], TODAY, (log) => addTo(log, 'water', 2));
    expect(logs).toEqual([{ ...emptyDay(TODAY), water: 2 }]);
    expect(addTo(emptyDay(TODAY), 'water', -1).water).toBe(0);
    expect(addTo(emptyDay(TODAY), 'sleepHours', 99).sleepHours).toBe(16);
  });

  it('should not keep a tick on a priority without words', () => {
    const written = changePriority(emptyDay(TODAY), 1, { title: 'Call home', done: true });
    expect(written.priorities[1]).toEqual({ title: 'Call home', done: true });
    expect(changePriority(written, 1, { title: ' ' }).priorities[1]?.done).toBe(false);
  });
});
