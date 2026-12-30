import { TestBed } from '@angular/core/testing';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { NotesService } from '@modules/notes/application/notes.service';

describe('NotesService', () => {
  it('should add, edit and remove a note', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(NotesService);
    const id = await service.add();
    await service.edit(id, { text: 'Hello' });
    expect(service.notes()).toEqual([{ id, title: '', text: 'Hello' }]);
    await service.remove(id);
    expect(service.notes()).toEqual([]);
  });
});
