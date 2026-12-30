import { Component, input, linkedSignal, output } from '@angular/core';
import { isLocalDate } from '@domain/dates/local-date';
import { TaskDraft } from '@domain/quick-add/quick-add';
import { Task } from '@domain/tasks/task';
import { injectFocus } from '@ui/shared/inject-focus';

@Component({
  selector: 'app-task-form',
  template: `
    <form class="form" (submit)="submit($event)">
      <label class="field">
        Task
        <input
          #titleInput
          name="title"
          required
          pattern=".*\\S.*"
          title="Give the task a name"
          maxlength="120"
          autocomplete="off"
          [value]="title()"
          (input)="title.set(titleInput.value)"
        />
      </label>
      <label class="field">
        Project (optional)
        <input
          #projectInput
          name="project"
          maxlength="40"
          autocomplete="off"
          list="task-projects"
          [value]="project()"
          (input)="project.set(projectInput.value)"
        />
      </label>
      <datalist id="task-projects">
        @for (name of projects(); track name) {
          <option [value]="name"></option>
        }
      </datalist>
      <label class="field">
        Due (optional)
        <input
          #dueInput
          name="due"
          type="date"
          [value]="due()"
          (change)="due.set(dueInput.value)"
        />
      </label>
      <label class="check">
        <input
          #importantInput
          type="checkbox"
          [checked]="important()"
          (change)="important.set(importantInput.checked)"
        />
        Important
      </label>
      <div class="actions">
        <button type="submit" class="button primary">Save task</button>
        <button type="button" class="button" (click)="cancelled.emit()">Cancel</button>
      </div>
    </form>
  `,
  styles: `
    .check {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-height: 2.75rem;
    }
  `,
})
export class TaskForm {
  readonly task = input.required<Task>();
  readonly projects = input.required<readonly string[]>();
  readonly saved = output<TaskDraft>();
  readonly cancelled = output();

  protected readonly title = linkedSignal(() => this.task().title);
  protected readonly project = linkedSignal(() => this.task().project);
  protected readonly due = linkedSignal<string>(() => this.task().due ?? '');
  protected readonly important = linkedSignal(() => this.task().important);

  constructor() {
    injectFocus()('input');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (!this.title().trim()) return;
    const due = this.due();
    this.saved.emit({
      title: this.title(),
      project: this.project(),
      due: isLocalDate(due) ? due : null,
      important: this.important(),
    });
  }
}
