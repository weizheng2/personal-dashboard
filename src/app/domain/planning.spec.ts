import { aTask, anEvent, days } from '@testing/builders';
import { endOf, eventsOn, placeEvents, toggleEvent, weekDays } from './calendar-event';
import { addTo, changeLog, changePriority, emptyDay } from './day-log';
import { localDate } from './local-date';
import { isLate, moveTask, projectsOf, tasksForToday } from './task';
import { changeWeek, latestBalance, summariseBalance, UNRATED } from './week-plan';

const TODAY = localDate('2026-12-30');
const [TOMORROW, NEXT_WEEK] = days('2026-12-31', '2027-01-06') as [typeof TODAY, typeof TODAY];

describe('tasks', () => {
  it('should remember when a task was finished, and forget it when reopened', () => {
    const done = moveTask(aTask(), 'done', TODAY);
    expect(done).toMatchObject({ status: 'done', doneOn: TODAY });
    expect(moveTask(done, 'doing', TODAY)).toMatchObject({ status: 'doing', doneOn: null });
  });

  it('should list what is late, due or done today, with important first', () => {
    const [yesterday] = days('2026-12-29');
    const late = aTask({ id: 'late', due: yesterday });
    const due = aTask({ id: 'due', due: TODAY, important: true });
    const doneBefore = aTask({ id: 'old', due: yesterday, status: 'done', doneOn: yesterday });
    const tasks = [
      late,
      due,
      doneBefore,
      aTask({ id: 'no-date' }),
      aTask({ id: 'x', due: TOMORROW }),
    ];
    expect(tasksForToday(tasks, TODAY).map((task) => task.id)).toEqual(['due', 'late']);
    expect(isLate(late, TODAY)).toBe(true);
    expect(isLate(due, TODAY)).toBe(false);
  });

  it('should count progress for each project', () => {
    const tasks = [
      aTask({ project: 'Site', status: 'done' }),
      aTask({ project: 'Site' }),
      aTask({ project: '' }),
    ];
    expect(projectsOf(tasks)).toEqual([{ name: 'Site', done: 1, total: 2 }]);
  });
});

describe('calendar events', () => {
  it('should repeat from the first day on', () => {
    const weekly = anEvent({ id: 'weekly', date: TODAY, repeat: 'weekly' });
    const daily = anEvent({ id: 'daily', date: TOMORROW, repeat: 'daily', start: 60 });
    const ids = (day: typeof TODAY) => eventsOn([weekly, daily], day).map((event) => event.id);
    expect(ids(TODAY)).toEqual(['weekly']);
    expect(ids(TOMORROW)).toEqual(['daily']);
    expect(ids(NEXT_WEEK)).toEqual(['daily', 'weekly']);
  });

  it('should tick only one day of a repeating event', () => {
    const event = toggleEvent(anEvent({ repeat: 'weekly' }), TODAY);
    expect(event.doneDays).toEqual([TODAY]);
    expect(toggleEvent(event, TODAY).doneDays).toEqual([]);
  });

  it('should put overlapping events side by side and reuse the full width afterwards', () => {
    const at = (id: string, start: number, minutes: number) => anEvent({ id, start, minutes });
    const placed = placeEvents([
      at('c', 660, 60),
      at('a', 540, 120),
      at('b', 600, 30),
      at('d', 630, 30),
    ]);
    expect(placed.map(({ event, lane, lanes }) => [event.id, lane, lanes])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['d', 1, 2],
      ['c', 0, 1],
    ]);
  });

  it('should end at midnight at the latest', () => {
    expect(endOf(anEvent({ start: 1410, minutes: 120 }))).toBe(1440);
  });

  it('should list a week from Monday to Sunday across the year', () => {
    expect(weekDays(TODAY)).toEqual(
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
});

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

describe('weekly balance', () => {
  it('should average the rated areas and name the lowest', () => {
    expect(summariseBalance(UNRATED)).toBeNull();
    expect(summariseBalance({ ...UNRATED, health: 8, money: 3, fun: 4 })).toEqual({
      average: 5,
      lowest: 'money',
    });
  });

  it('should keep the last rating until there is a newer one', () => {
    const [first, second] = days('2026-12-21', '2026-12-28') as [typeof TODAY, typeof TODAY];
    const rated = { ...UNRATED, work: 6 };
    const weeks = changeWeek(changeWeek([], second, { focus: 'Rest' }), first, { balance: rated });
    expect(latestBalance(weeks, second)).toEqual(rated);
  });
});
