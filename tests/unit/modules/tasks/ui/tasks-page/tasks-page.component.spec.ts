import { TestBed } from '@angular/core/testing';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { aDashboard, aTask } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TasksPage } from '@modules/tasks/ui/tasks-page/tasks-page.component';

async function open(dashboard: Dashboard) {
  const { store } = await setupApplication(dashboard);
  const fixture = TestBed.createComponent(TasksPage);
  const page = fixture.nativeElement as HTMLElement;
  document.body.append(page);
  await fixture.whenStable();
  const press = async (text: string) => {
    [...page.querySelectorAll('button')]
      .find((b) => b.textContent.trim().startsWith(text))
      ?.click();
    await fixture.whenStable();
  };
  const column = (status: string) =>
    [...page.querySelectorAll(`[aria-labelledby=column-${status}] .title`)].map(
      (title) => title.textContent,
    );
  return { page, press, column, fixture, store };
}

describe('TasksPage', () => {
  it('should file a typed task and undo it', async () => {
    const { page, press, column, fixture } = await open(aDashboard());
    const box = page.querySelector<HTMLInputElement>('app-quick-add input');
    if (!box) throw new Error('The box is missing');
    box.value = 'Send the draft Friday #Site !';
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await press('Add');
    expect(column('todo')).toEqual(['Send the draft']);
    expect(page.querySelector('[role=status]')?.textContent).toContain(
      'Task added: Send the draft, due Friday, in Site.',
    );
    expect(box.value).toBe('');
    await press('Undo');
    expect(column('todo')).toEqual([]);
    expect(document.activeElement).toBe(box);
  });

  it('should move a task across the board and keep the focus on it', async () => {
    const { page, press, column, fixture } = await open(aDashboard({ tasks: [aTask()] }));
    await press('Start');
    expect(column('doing')).toEqual(['Buy lamps']);
    page.querySelector<HTMLInputElement>('article input')?.click();
    await fixture.whenStable();
    expect(column('done')).toEqual(['Buy lamps']);
    expect(document.activeElement).toBe(page.querySelector('article input'));
  });

  it('should move a task by dragging it', async () => {
    const { page, column, fixture } = await open(aDashboard({ tasks: [aTask()] }));
    const done = page.querySelector('[aria-labelledby=column-done]');
    done?.dispatchEvent(new Event('drop', { cancelable: true }));
    expect(column('todo')).toEqual(['Buy lamps']);
    page.querySelector('article')?.dispatchEvent(new Event('dragstart'));
    done?.dispatchEvent(new Event('drop', { cancelable: true }));
    await fixture.whenStable();
    expect(column('done')).toEqual(['Buy lamps']);
  });

  it('should show one project, and all of them again once it is gone', async () => {
    const tasks = [aTask({ project: 'Site', status: 'done' }), aTask({ id: 'b', title: 'Rest' })];
    const { press, column, store } = await open(aDashboard({ tasks }));
    await press('Site');
    expect([column('todo'), column('done')]).toEqual([[], ['Buy lamps']]);
    await press('Clear these');
    await press('Clear');
    expect(store.dashboard().tasks).toHaveLength(1);
    expect(column('todo')).toEqual(['Rest']);
  });
});
