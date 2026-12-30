import { computed, inject, Injectable } from '@angular/core';
import {
  addTo,
  changeLog,
  changePriority,
  DayLog,
  logOn,
  Priority,
  Tracker,
} from '../domain/day-log';
import { addDays } from '@shared/domain/local-date';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from './today.service';

/** What is written down about today. */
@Injectable({ providedIn: 'root' })
export class DayLogService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  readonly log = computed(() => logOn(this.store.dashboard().days, this.today()));
  /** The last seven days, ending today. */
  readonly recent = computed(() =>
    Array.from({ length: 7 }, (_, index) =>
      logOn(this.store.dashboard().days, addDays(this.today(), index - 6)),
    ),
  );

  async track(tracker: Tracker, amount: number): Promise<void> {
    await this.change((log) => addTo(log, tracker, amount));
  }

  async changePriority(index: number, change: Partial<Priority>): Promise<void> {
    await this.change((log) => changePriority(log, index, change));
  }

  private change(change: (log: DayLog) => DayLog): Promise<void> {
    return this.store.update((dashboard) => ({
      ...dashboard,
      days: changeLog(dashboard.days, this.today(), change),
    }));
  }
}
