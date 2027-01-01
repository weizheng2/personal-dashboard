import {
  addTodo,
  MAX_TODOS,
  renameTodo,
  Todo,
  todosOn,
  toggleTodo,
} from '@modules/todos/domain/todo';
import { localDate } from '@shared/domain/local-date';

const today = localDate('2026-12-30');
const todo = (id: string, doneOn: string | null = null): Todo => ({
  id,
  text: id,
  doneOn: doneOn === null ? null : localDate(doneOn),
});

describe('todos', () => {
  it('should show a ticked one until the end of the day', () => {
    const todos = [todo('left'), todo('today', '2026-12-30'), todo('before', '2026-12-29')];
    expect(todosOn(todos, today).map(({ id }) => id)).toEqual(['left', 'today']);
  });

  it('should only add to a list with room, and not count what is gone', () => {
    const full = Array.from({ length: MAX_TODOS }, (_, index) => todo(`${index}`));
    expect(addTodo(full, { id: 'new', text: 'New' }, today)).toBe(full);
    const withRoom = [todo('0', '2026-12-29'), ...full.slice(1)];
    expect(addTodo(withRoom, { id: 'new', text: ' New ' }, today)).toEqual([
      ...full.slice(1),
      { id: 'new', text: 'New', doneOn: null },
    ]);
    expect(addTodo([], { id: 'new', text: ' ' }, today)).toEqual([]);
  });

  it('should tick, take back and rename', () => {
    const ticked = toggleTodo([todo('a')], 'a', today);
    expect(ticked).toEqual([todo('a', '2026-12-30')]);
    expect(toggleTodo(ticked, 'a', today)).toEqual([todo('a')]);
    expect(renameTodo([todo('a')], 'a', ' b ')[0]?.text).toBe('b');
    expect(renameTodo([todo('a')], 'a', ' ')[0]?.text).toBe('a');
  });
});
