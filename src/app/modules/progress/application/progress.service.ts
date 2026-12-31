import { inject, Injectable } from '@angular/core';
import { PeriodSummary, summarisePeriod } from '../domain/period-summary';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { LocalDate } from '@shared/domain/local-date';
import { PeriodKind } from '@shared/domain/period';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly dashboard = inject(DashboardStore).dashboard;
  private readonly today = inject(TodayService).today;

  /** The week, month or year that starts on that day. */
  summary(kind: PeriodKind, first: LocalDate): PeriodSummary {
    return summarisePeriod(this.dashboard(), kind, first, this.today());
  }
}
