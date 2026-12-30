import { TestBed } from '@angular/core/testing';
import { aDashboard, aTask } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TasksService } from '@modules/tasks/application/tasks.service';

describe('TasksService', () => {
  it('should finish a task today and clear only the finished ones of a project', async () => {
    const tasks = [
      aTask({ id: 'a', project: 'Site' }),
      aTask({ id: 'b', status: 'done' }),
      aTask({ id: 'c', project: 'Site' }),
    ];
    await setupApplication(aDashboard({ tasks }));
    const service = TestBed.inject(TasksService);
    await service.move('a', 'done');
    expect(service.tasks()[0]).toMatchObject({ status: 'done', doneOn: '2026-12-30' });
    await service.clearDone('Site');
    expect(service.tasks().map((task) => task.id)).toEqual(['b', 'c']);
    await service.clearDone(null);
    expect(service.tasks().map((task) => task.id)).toEqual(['c']);
  });

  it('should keep the old title when the new one is blank', async () => {
    await setupApplication(aDashboard({ tasks: [aTask()] }));
    const service = TestBed.inject(TasksService);
    await service.edit('task-1', { ...aTask(), title: '  ' });
    expect(service.tasks()).toEqual([aTask()]);
  });
});
