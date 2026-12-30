import { Component, computed, inject, signal } from '@angular/core';
import { TasksService } from '../../application/tasks.service';
import { TodayService } from '@modules/today/application/today.service';
import { TaskDraft } from '@modules/quick-add/domain/quick-add';
import { isLate, sortTasks, TaskStatus } from '../../domain/task';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { formatNearDay } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { QuickAdd } from '@modules/quick-add/ui/quick-add/quick-add.component';
import { TaskForm } from '../task-form/task-form.component';

const COLUMNS: readonly { status: TaskStatus; label: string; empty: string }[] = [
  { status: 'todo', label: 'To do', empty: 'Nothing waiting.' },
  { status: 'doing', label: 'Doing', empty: 'Start something from To do.' },
  { status: 'done', label: 'Done', empty: 'Finished tasks land here.' },
];

@Component({
  selector: 'app-tasks-page',
  imports: [ConfirmButton, QuickAdd, TaskForm],
  templateUrl: './tasks-page.component.html',
  styleUrl: './tasks-page.component.css',
})
export class TasksPage {
  private readonly service = inject(TasksService);
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();

  protected readonly examples = ['Send the draft Friday #Site !', 'Book the dentist tomorrow'];

  /** `null` shows every project. */
  private readonly chosen = signal<string | null>(null);
  protected readonly project = computed(() => {
    const chosen = this.chosen();
    return this.service.projects().some(({ name }) => name === chosen) ? chosen : null;
  });
  protected readonly filters = computed(() => {
    const tasks = this.service.tasks();
    const all = {
      name: null,
      label: 'Everything',
      done: tasks.filter((task) => task.status === 'done').length,
      total: tasks.length,
    };
    return [all, ...this.service.projects().map((item) => ({ ...item, label: item.name }))];
  });
  protected readonly projectNames = computed(() => this.service.projects().map(({ name }) => name));

  protected readonly left = computed(
    () => this.service.tasks().filter((task) => task.status !== 'done').length,
  );

  protected readonly columns = computed(() => {
    const project = this.project();
    const tasks = sortTasks(
      this.service.tasks().filter((task) => project === null || task.project === project),
    );
    return COLUMNS.map((column) => ({
      ...column,
      tasks: tasks
        .filter((task) => task.status === column.status)
        .map((task) => ({
          task,
          late: isLate(task, this.today()),
          due: task.due ? formatNearDay(task.due, this.today()) : '',
        })),
    }));
  });

  protected readonly editing = signal<string | null>(null);
  private readonly dragged = signal<string | null>(null);
  protected readonly target = signal<TaskStatus | null>(null);

  protected choose(project: string | null): void {
    this.chosen.set(project);
  }

  protected move(id: string, status: TaskStatus): void {
    void this.service.move(id, status);
    this.focus(`[data-task=${JSON.stringify(id)}] input`);
  }

  protected save(id: string, draft: TaskDraft): void {
    void this.service.edit(id, draft);
    this.close();
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.editing.set(null);
    this.focus('app-quick-add input');
  }

  protected clearDone(): void {
    void this.service.clearDone(this.project());
    this.focus('app-quick-add input');
  }

  protected close(): void {
    const id = this.editing();
    this.editing.set(null);
    this.focus(`[data-edit=${JSON.stringify(id)}]`);
  }

  protected drag(event: DragEvent, id: string): void {
    this.dragged.set(id);
    // Firefox only starts a drag that carries data.
    event.dataTransfer?.setData('text/plain', id);
  }

  protected dragOver(event: DragEvent, status: TaskStatus): void {
    if (this.dragged() === null) return;
    event.preventDefault();
    this.target.set(status);
  }

  protected drop(event: DragEvent, status: TaskStatus): void {
    const id = this.dragged();
    if (id === null) return;
    event.preventDefault();
    void this.service.move(id, status);
    this.endDrag();
  }

  protected endDrag(): void {
    this.dragged.set(null);
    this.target.set(null);
  }
}
