import { computed, inject, Injectable } from '@angular/core';
import {
  changeTracker,
  entryAmount,
  scheduleOf,
  setAmount,
  toggleDay,
  Tracker,
  TrackerDetails,
} from '../domain/tracker';
import { LocalDate } from '@shared/domain/local-date';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';
import { TodayService } from '@modules/today/application/today.service';

export interface TrackerDraft extends Pick<Tracker, 'name' | 'why' | 'target' | 'status'> {
  readonly timesPerWeek: number;
  /** A new category has no id yet. */
  readonly categories: readonly { readonly id?: string; readonly name: string }[];
}

@Injectable({ providedIn: 'root' })
export class TrackersService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  readonly trackers = computed(() => this.store.dashboard().trackers);
  /** What Today asks for, with the focus first. */
  readonly current = computed(() => [
    ...this.trackers().filter((tracker) => tracker.status === 'focus'),
    ...this.trackers().filter((tracker) => tracker.status === 'active'),
  ]);

  async toggle(id: string, day: LocalDate): Promise<void> {
    await this.changeOne(id, (tracker) => toggleDay(tracker, day, this.today()));
  }

  async setAmount(
    id: string,
    day: LocalDate,
    categoryId: string | null,
    amount: number | null,
  ): Promise<void> {
    await this.changeOne(id, (tracker) =>
      setAmount(tracker, day, categoryId, amount, this.today()),
    );
  }

  async addAmount(
    id: string,
    day: LocalDate,
    categoryId: string | null,
    amount: number,
  ): Promise<void> {
    await this.changeOne(id, (tracker) => {
      const total = (entryAmount(tracker, day, categoryId) ?? 0) + amount;
      return setAmount(tracker, day, categoryId, Math.max(0, total), this.today());
    });
  }

  async add(draft: TrackerDraft): Promise<void> {
    if (!draft.name.trim()) return;
    await this.change((trackers) => [
      ...trackers,
      { id: newId(), entries: [], ...fromDraft(draft) },
    ]);
  }

  async edit(id: string, draft: TrackerDraft): Promise<void> {
    if (!draft.name.trim()) return;
    await this.changeOne(id, (tracker) => changeTracker(tracker, fromDraft(draft)));
  }

  async remove(id: string): Promise<void> {
    await this.change((trackers) => trackers.filter((tracker) => tracker.id !== id));
  }

  /** One place up (-1) or down (1). */
  async move(id: string, places: -1 | 1): Promise<void> {
    await this.change((trackers) => {
      const from = trackers.findIndex((tracker) => tracker.id === id);
      const tracker = trackers[from];
      const to = from + places;
      if (!tracker || to < 0 || to >= trackers.length) return trackers;
      const others = trackers.filter((other) => other !== tracker);
      return [...others.slice(0, to), tracker, ...others.slice(to)];
    });
  }

  private changeOne(id: string, change: (tracker: Tracker) => Tracker): Promise<void> {
    return this.change((trackers) =>
      trackers.map((tracker) => (tracker.id === id ? change(tracker) : tracker)),
    );
  }

  private change(change: (trackers: readonly Tracker[]) => readonly Tracker[]): Promise<void> {
    return this.store.update((dashboard) => ({
      ...dashboard,
      trackers: change(dashboard.trackers),
    }));
  }
}

function fromDraft({
  name,
  why,
  target,
  status,
  timesPerWeek,
  categories,
}: TrackerDraft): TrackerDetails {
  return {
    name: name.trim(),
    why: why.trim(),
    target,
    status,
    schedule: scheduleOf(timesPerWeek),
    categories:
      target.kind === 'check'
        ? []
        : categories
            .filter((category) => category.name.trim())
            .map((category) => ({ id: category.id ?? newId(), name: category.name.trim() })),
  };
}
