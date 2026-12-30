import { TestBed } from '@angular/core/testing';
import { aDashboard, aTask } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { QuickAddService } from '@modules/quick-add/application/quick-add.service';

describe('QuickAddService', () => {
  it('should file each line where it belongs, and undo them together', async () => {
    const { store } = await setupApplication(aDashboard({ tasks: [aTask()] }));
    const added = await TestBed.inject(QuickAddService).add('Dentist Friday 5pm\n\nOrder paint');
    expect(store.dashboard().events).toMatchObject([{ title: 'Dentist', start: 1020 }]);
    expect(store.dashboard().tasks).toMatchObject([
      { title: 'Buy lamps' },
      { title: 'Order paint', status: 'todo', doneOn: null },
    ]);
    await added?.undo();
    expect(store.dashboard()).toEqual(aDashboard({ tasks: [aTask()] }));
  });

  it('should do nothing without text', async () => {
    await setupApplication(aDashboard());
    expect(await TestBed.inject(QuickAddService).add(' \n ')).toBeNull();
  });
});
