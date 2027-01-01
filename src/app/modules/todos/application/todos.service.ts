import { computed, inject, Injectable } from '@angular/core';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { newId } from '@shared/application/new-id';
import { addTodo, MAX_TODOS, renameTodo, Todo, todosOn, toggleTodo } from '../domain/todo';

@Injectable({ providedIn: 'root' })
export class TodosService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  readonly todos = computed(() => todosOn(this.store.dashboard().todos, this.today()));
  readonly isFull = computed(() => this.todos().length >= MAX_TODOS);

  async add(text: string): Promise<void> {
    await this.change((todos) => addTodo(todos, { id: newId(), text }, this.today()));
  }

  async rename(id: string, text: string): Promise<void> {
    await this.change((todos) => renameTodo(todos, id, text));
  }

  async toggle(id: string): Promise<void> {
    await this.change((todos) => toggleTodo(todos, id, this.today()));
  }

  async remove(id: string): Promise<void> {
    await this.change((todos) => todos.filter((todo) => todo.id !== id));
  }

  private change(change: (todos: readonly Todo[]) => readonly Todo[]): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, todos: change(dashboard.todos) }));
  }
}
