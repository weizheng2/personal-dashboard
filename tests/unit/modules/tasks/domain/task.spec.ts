import { aTask, days } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import { isLate, moveTask, projectsOf, tasksForToday } from '@modules/tasks/domain/task';

const TODAY = localDate('2026-12-30');
const TOMORROW = localDate('2026-12-31');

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
