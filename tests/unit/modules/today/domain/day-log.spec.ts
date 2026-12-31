import { localDate } from '@shared/domain/local-date';
import { changeLog, changePriority, emptyDay } from '@modules/today/domain/day-log';

const TODAY = localDate('2026-12-30');

describe('day logs', () => {
  it('should create the day on the first change', () => {
    const logs = changeLog([], TODAY, (log) => changePriority(log, 0, { title: 'Rest' }));
    expect(logs).toEqual([changePriority(emptyDay(TODAY), 0, { title: 'Rest' })]);
  });

  it('should not keep a tick on a priority without words', () => {
    const written = changePriority(emptyDay(TODAY), 1, { title: 'Call home', done: true });
    expect(written.priorities[1]).toEqual({ title: 'Call home', done: true });
    expect(changePriority(written, 1, { title: ' ' }).priorities[1]?.done).toBe(false);
  });
});
