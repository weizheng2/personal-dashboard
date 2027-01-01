import { LocalDate } from '@shared/domain/local-date';

/** Few on purpose: it is for what is on your mind now, not for everything (ADR-018). */
export const MAX_TODOS = 5;
export const MAX_TODO_LENGTH = 60;

export interface Todo {
  readonly id: string;
  readonly text: string;
  /** The day it was ticked. It stays until the end of that day. */
  readonly doneOn: LocalDate | null;
}

export function todosOn(todos: readonly Todo[], today: LocalDate): Todo[] {
  return todos.filter(({ doneOn }) => doneOn === null || doneOn >= today);
}

/** A full list stays as it is. */
export function addTodo(
  todos: readonly Todo[],
  { id, text }: Pick<Todo, 'id' | 'text'>,
  today: LocalDate,
): readonly Todo[] {
  const left = todosOn(todos, today);
  if (!text.trim() || left.length >= MAX_TODOS) return todos;
  return [...left, { id, text: text.trim(), doneOn: null }];
}

/** An empty text leaves it as it was. */
export function renameTodo(todos: readonly Todo[], id: string, text: string): readonly Todo[] {
  if (!text.trim()) return todos;
  return todos.map((todo) => (todo.id === id ? { ...todo, text: text.trim() } : todo));
}

export function toggleTodo(todos: readonly Todo[], id: string, today: LocalDate): readonly Todo[] {
  return todos.map((todo) =>
    todo.id === id ? { ...todo, doneOn: todo.doneOn === null ? today : null } : todo,
  );
}
