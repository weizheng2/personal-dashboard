import { TestBed } from '@angular/core/testing';
import { TodoList } from '@modules/todos/ui/todo-list/todo-list.component';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';

async function open(texts: readonly string[] = []) {
  const todos = texts.map((text) => ({ id: text, text, doneOn: null }));
  const { store } = await setupApplication(aDashboard({ todos }));
  const fixture = TestBed.createComponent(TodoList);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  document.body.append(page);
  const write = async (selector: string, text: string) => {
    const field = page.querySelector<HTMLInputElement>(selector);
    if (!field) throw new Error(`There is no ${selector}`);
    field.focus();
    field.value = text;
    field.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };
  return { page, fixture, write, todos: () => store.dashboard().todos };
}

describe('TodoList', () => {
  it('should add, change, tick and delete', async () => {
    const { page, fixture, write, todos } = await open();
    await write('.new', 'Buy soil');
    expect(page.querySelector<HTMLInputElement>('.new')?.value).toBe('');
    await write('.text', 'Buy pots');
    page.querySelector<HTMLInputElement>('[type=checkbox]')?.click();
    await fixture.whenStable();
    expect(todos()).toMatchObject([{ text: 'Buy pots', doneOn: '2026-12-30' }]);
    page.querySelector('button')?.click();
    await fixture.whenStable();
    expect(todos()).toEqual([]);
    expect(document.activeElement).toBe(page.querySelector('.new'));
  });

  it('should have no room for a sixth, and keep the focus', async () => {
    const { page, write } = await open(['a', 'b', 'c', 'd']);
    await write('.new', 'e');
    expect(page.querySelector('.new')).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('li:last-child .text'));
  });
});
