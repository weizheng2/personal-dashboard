import { computed, inject, Injectable } from '@angular/core';
import {
  changeTracker,
  entryAmount,
  isDueOn,
  isKeptOn,
  isOpenOn,
  scheduleOf,
  setAmount,
  STATUSES,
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
  /** The focus first and what is paused last. */
  readonly ordered = computed(() =>
    STATUSES.flatMap((status) => this.trackers().filter((tracker) => tracker.status === status)),
  );
  /** What Today asks for. */
  readonly current = computed(() =>
    this.ordered().filter((tracker) => tracker.status !== 'paused'),
  );
  readonly progress = computed(() => this.progressOn(this.today()));

  /** A past day only asks for what was already being logged. */
  progressOn(day: LocalDate): { done: number; total: number; open: Tracker[] } {
    const today = this.today();
    const due = this.current().filter(
      (tracker) =>
        (day === today || (tracker.entries[0]?.date ?? today) <= day) && isDueOn(tracker, day),
    );
    return {
      done: due.filter((tracker) => isKeptOn(tracker, day)).length,
      total: due.length,
      open: due.filter((tracker) => isOpenOn(tracker, day)),
    };
  }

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

  /** One place up (-1) or down (1), among the trackers it is shown with. */
  async move(id: string, places: -1 | 1): Promise<void> {
    await this.change((trackers) => {
      const moved = trackers.find((tracker) => tracker.id === id);
      const group = trackers.filter((tracker) => tracker.status === moved?.status);
      const other = moved && group[group.indexOf(moved) + places];
      if (!moved || !other) return trackers;
      return trackers.map((tracker) =>
        tracker === moved ? other : tracker === other ? moved : tracker,
      );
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
