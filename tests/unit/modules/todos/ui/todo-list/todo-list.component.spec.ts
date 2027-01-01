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
  const press = async (selector: string) => {
    page.querySelector<HTMLButtonElement>(selector)?.click();
    await fixture.whenStable();
  };
  return { page, fixture, press, write, todos: () => store.dashboard().todos };
}

describe('TodoList', () => {
  it('should add, change, tick and delete', async () => {
    const { page, press, write, todos } = await open();
    expect(page.querySelector('.new')).toBeNull();
    await press('.add');
    expect(document.activeElement).toBe(page.querySelector('.new'));
    await write('.new', 'Buy soil');
    expect(page.querySelector<HTMLInputElement>('.new')?.value).toBe('');
    await write('.text', 'Buy pots');
    await press('.tick');
    expect(todos()).toMatchObject([{ text: 'Buy pots', doneOn: '2026-12-30' }]);
    expect(page.querySelector('.tick')?.getAttribute('aria-pressed')).toBe('true');
    await press('.bin');
    expect(todos()).toEqual([]);
    expect(document.activeElement).toBe(page.querySelector('.add'));
  });

  it('should have no room for a fourth, and keep the focus', async () => {
    const { page, press, write } = await open(['a', 'b']);
    await press('.add');
    await write('.new', 'c');
    expect(page.querySelector('.new, .add')).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('li:last-child .tick'));
  });

  it('should close the new field with Escape and add nothing', async () => {
    const { page, fixture, press, todos } = await open();
    await press('.add');
    page.querySelector('.new')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(page.querySelector('.new')).toBeNull();
    expect(document.activeElement).toBe(page.querySelector('.add'));
    expect(todos()).toEqual([]);
  });
});
