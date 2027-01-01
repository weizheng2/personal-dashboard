import { Component, inject } from '@angular/core';
import { injectFocus } from '@shared/ui/inject-focus';
import { TodosService } from '../../application/todos.service';
import { MAX_TODO_LENGTH, Todo } from '../../domain/todo';

/** A few short things to do, each changed where it is written. */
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

  protected add(field: HTMLInputElement): void {
    void this.service.add(field.value);
    field.value = '';
    // The field goes away with the last one that fits, and focus with it.
    if (this.service.isFull() && document.activeElement === field)
      this.focus('li:last-child .text');
  }

  protected rename(todo: Todo, field: HTMLInputElement): void {
    if (!field.value.trim()) field.value = todo.text;
    void this.service.rename(todo.id, field.value);
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.focus('.new');
  }
}
