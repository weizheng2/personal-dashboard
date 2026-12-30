import { TestBed } from '@angular/core/testing';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { NotesService } from './notes.service';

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
