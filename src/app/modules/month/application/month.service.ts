import { inject, Injectable } from '@angular/core';
import { Month, monthOf } from '../domain/month';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { LocalDate } from '@shared/domain/local-date';

@Injectable({ providedIn: 'root' })
export class MonthService {
  private readonly dashboard = inject(DashboardStore).dashboard;
  private readonly today = inject(TodayService).today;

  /** The month that starts on that day. */
  month(first: LocalDate): Month {
    return monthOf(this.dashboard(), first, this.today());
  }
}
