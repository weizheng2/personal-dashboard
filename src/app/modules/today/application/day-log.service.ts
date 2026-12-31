import { computed, inject, Injectable } from '@angular/core';
import { changeLog, DayLog, logOn } from '../domain/day-log';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { TodayService } from './today.service';

/** What is written down about each day. */
@Injectable({ providedIn: 'root' })
export class DayLogService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;
  private readonly logs = computed(() => this.store.dashboard().days);

  /** The days with something written down, newest first. */
  readonly written = computed(() =>
    this.logs()
      .filter((log) => log.score !== null || log.recap.trim())
      .sort((a, b) => (a.date > b.date ? -1 : 1)),
  );

  on(day: LocalDate): DayLog {
    return logOn(this.logs(), day);
  }

  /** The days before today, newest first, also when nothing was written down. */
  earlier(count: number): DayLog[] {
    return Array.from({ length: count }, (_, index) => this.on(addDays(this.today(), -index - 1)));
  }

  async change(day: LocalDate, change: Partial<Omit<DayLog, 'date'>>): Promise<void> {
    if (day > this.today()) return;
    await this.store.update((dashboard) => ({
      ...dashboard,
      days: changeLog(dashboard.days, day, change),
    }));
  }
}
