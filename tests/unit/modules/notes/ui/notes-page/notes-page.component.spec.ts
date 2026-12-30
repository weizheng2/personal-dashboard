import { TestBed } from '@angular/core/testing';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { NotesPage } from '@modules/notes/ui/notes-page/notes-page.component';

describe('NotesPage', () => {
  it('should add a note, save it while typing and ask before deleting', async () => {
    const { store } = await setupApplication(aDashboard());
    const fixture = TestBed.createComponent(NotesPage);
    const page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    const press = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text)?.click();
      await fixture.whenStable();
    };
    await fixture.whenStable();
    await press('New note');
    expect(document.activeElement).toBe(page.querySelector('input'));
    const text = page.querySelector('textarea');
    if (!text) throw new Error('The note is missing');
    text.value = 'Hello';
    text.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(store.dashboard().notes).toMatchObject([{ title: '', text: 'Hello' }]);
    await press('Delete');
    expect(store.dashboard().notes).toHaveLength(1);
    await press('Delete note');
    expect(store.dashboard().notes).toEqual([]);
    expect(document.activeElement).toBe(page.querySelector('.add'));
  });
});
