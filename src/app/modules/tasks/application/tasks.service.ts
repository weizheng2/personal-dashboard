import { computed, inject, Injectable } from '@angular/core';
import { TaskDraft } from '@modules/quick-add/domain/quick-add';
import { moveTask, projectsOf, Task, tasksForToday, TaskStatus } from '../domain/task';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  readonly tasks = computed(() => this.store.dashboard().tasks);
  readonly projects = computed(() => projectsOf(this.tasks()));
  readonly forToday = computed(() => tasksForToday(this.tasks(), this.today()));

  async edit(id: string, draft: TaskDraft): Promise<void> {
    if (!draft.title.trim()) return;
    const clean = { ...draft, title: draft.title.trim(), project: draft.project.trim() };
    await this.change((tasks) =>
      tasks.map((task) => (task.id === id ? { ...task, ...clean } : task)),
    );
  }

  async move(id: string, status: TaskStatus): Promise<void> {
    await this.change((tasks) =>
      tasks.map((task) => (task.id === id ? moveTask(task, status, this.today()) : task)),
    );
  }

  async remove(id: string): Promise<void> {
    await this.change((tasks) => tasks.filter((task) => task.id !== id));
  }

  /** Clears the finished tasks of one project, or of all of them. */
  async clearDone(project: string | null): Promise<void> {
    await this.change((tasks) =>
      tasks.filter(
        (task) => task.status !== 'done' || (project !== null && task.project !== project),
      ),
    );
  }

  private change(change: (tasks: readonly Task[]) => readonly Task[]): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, tasks: change(dashboard.tasks) }));
  }
}
