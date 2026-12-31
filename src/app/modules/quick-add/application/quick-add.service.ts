import { inject, Injectable } from '@angular/core';
import { parseQuickAdd, QuickAddItem, QuickAddTarget } from '../domain/quick-add';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';
import { TodayService } from '@modules/today/application/today.service';

export interface Added {
  readonly items: readonly QuickAddItem[];
  readonly undo: () => Promise<void>;
}

@Injectable({ providedIn: 'root' })
export class QuickAddService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  /** Files each line as a task or an event. Returns `null` when there is nothing to add. */
  async add(text: string, target: QuickAddTarget = 'auto'): Promise<Added | null> {
    const items = text.split('\n').flatMap((line) => parseQuickAdd(line, this.today(), target));
    if (items.length === 0) return null;
    const tasks = items.flatMap((item) =>
      item.kind === 'task'
        ? [{ id: newId(), status: 'todo' as const, doneOn: null, ...item.draft }]
        : [],
    );
    const events = items.flatMap((item) =>
      item.kind === 'event' ? [{ id: newId(), skippedDays: [], until: null, ...item.draft }] : [],
    );
    await this.store.update((dashboard) => ({
      ...dashboard,
      tasks: [...dashboard.tasks, ...tasks],
      events: [...dashboard.events, ...events],
    }));
    const added = new Set([...tasks, ...events].map((item) => item.id));
    const undo = () =>
      this.store.update((dashboard) => ({
        ...dashboard,
        tasks: dashboard.tasks.filter((task) => !added.has(task.id)),
        events: dashboard.events.filter((event) => !added.has(event.id)),
      }));
    return { items, undo };
  }
}
