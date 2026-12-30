import { computed, inject, Injectable } from '@angular/core';
import { CalendarEvent, toggleEvent } from '@domain/calendar/calendar-event';
import { LocalDate } from '@domain/dates/local-date';
import { EventDraft } from '@domain/quick-add/quick-add';
import { DashboardStore } from '../dashboard/dashboard.store';

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly store = inject(DashboardStore);

  readonly events = computed(() => this.store.dashboard().events);

  async edit(id: string, draft: EventDraft): Promise<void> {
    const title = draft.title.trim();
    if (!title) return;
    await this.change((events) =>
      events.map((event) => (event.id === id ? { ...event, ...draft, title } : event)),
    );
  }

  async toggle(id: string, day: LocalDate): Promise<void> {
    await this.change((events) =>
      events.map((event) => (event.id === id ? toggleEvent(event, day) : event)),
    );
  }

  async remove(id: string): Promise<void> {
    await this.change((events) => events.filter((event) => event.id !== id));
  }

  private change(
    change: (events: readonly CalendarEvent[]) => readonly CalendarEvent[],
  ): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, events: change(dashboard.events) }));
  }
}
