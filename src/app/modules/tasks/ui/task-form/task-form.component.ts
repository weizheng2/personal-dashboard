import { Component, input, linkedSignal, output } from '@angular/core';
import { isLocalDate } from '@shared/domain/local-date';
import { TaskDraft } from '@modules/quick-add/domain/quick-add';
import { Task } from '../../domain/task';
import { injectFocus } from '@shared/ui/inject-focus';

@Component({
  selector: 'app-task-form',
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.css',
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
