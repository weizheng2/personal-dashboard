import { Component, inject, signal } from '@angular/core';
import { injectFocus } from '@shared/ui/inject-focus';
import { TodosService } from '../../application/todos.service';
import { MAX_TODO_LENGTH, Todo } from '../../domain/todo';

/** The few things that matter most today, each changed where it is written. */
@Component({
  selector: 'app-todo-list',
  host: { class: 'card', role: 'region', 'aria-labelledby': 'todo-title' },
  templateUrl: './todo-list.component.html',
  styleUrl: './todo-list.component.css',
})
export class TodoList {
  protected readonly service = inject(TodosService);
  protected readonly maxLength = MAX_TODO_LENGTH;
  private readonly focus = injectFocus();

  /** Whether there is a field for a new one. */
  protected readonly isAdding = signal(false);

  protected open(): void {
    this.isAdding.set(true);
    this.focus('.new');
  }

  /** The field stays for the next one, until the list is full or something else is chosen. */
  protected add(field: HTMLInputElement): void {
    void this.service.add(field.value);
    field.value = '';
    if (!this.service.isFull()) return;
    this.isAdding.set(false);
    if (document.activeElement === field) this.focus('li:last-child .tick');
  }

  protected cancel(field: HTMLInputElement): void {
    field.value = '';
    this.isAdding.set(false);
    this.focus('.add');
  }

  protected rename(todo: Todo, field: HTMLInputElement): void {
    if (!field.value.trim()) field.value = todo.text;
    void this.service.rename(todo.id, field.value);
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.focus('.add');
  }
}
