import { computed, inject, Injectable } from '@angular/core';
import { CalendarEvent, changeFrom, EventDraft, removeFrom, Scope } from '../domain/calendar-event';
import { LocalDate } from '@shared/domain/local-date';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly store = inject(DashboardStore);

  readonly events = computed(() => this.store.dashboard().events);

  /** Returns the id of the new event, or `null` when it has no title. */
  async add(draft: EventDraft): Promise<string | null> {
    const title = draft.title.trim();
    if (!title) return null;
    const id = newId();
    await this.change((events) => [
      ...events,
      { ...draft, id, title, skippedDays: [], until: null },
    ]);
    return id;
  }

  /** Changes an event opened on one of its days. Returns the id of what changed. */
  async edit(id: string, day: LocalDate, draft: EventDraft, scope: Scope): Promise<string> {
    let changedId = id;
    await this.change((events) =>
      events.flatMap((event) => {
        if (event.id !== id) return [event];
        const title = draft.title.trim() || event.title;
        const result = changeFrom(event, day, { ...draft, title }, scope, newId());
        changedId = result.at(-1)?.id ?? id;
        return result;
      }),
    );
    return changedId;
  }

  async remove(id: string, day: LocalDate, scope: Scope): Promise<void> {
    await this.change((events) =>
      events.flatMap((event) => (event.id === id ? removeFrom(event, day, scope) : [event])),
    );
  }

  private change(
    change: (events: readonly CalendarEvent[]) => readonly CalendarEvent[],
  ): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, events: change(dashboard.events) }));
  }
}
