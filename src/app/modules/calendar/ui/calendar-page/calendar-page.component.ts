import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import { TodayService } from '@modules/today/application/today.service';
import { LocalDate } from '@shared/domain/local-date';
import { PeriodKind, startOf } from '@shared/domain/period';
import { PeriodHeader } from '@shared/ui/period-header/period-header.component';
import { CalendarMonth } from '../calendar-month/calendar-month.component';
import { CalendarYear } from '../calendar-year/calendar-year.component';
import { Timetable } from '../timetable/timetable.component';

@Component({
  selector: 'app-calendar-page',
  imports: [CalendarMonth, CalendarYear, PeriodHeader, Timetable],
  templateUrl: './calendar-page.component.html',
})
export class CalendarPage {
  private readonly router = inject(Router);
  protected readonly today = inject(TodayService).today;

  /** Comes from the address. */
  readonly kind = input<PeriodKind>('week');

  protected readonly day = linkedSignal(() => this.today());
  protected readonly first = computed(() => startOf(this.kind(), this.day()));

  protected show(kind: PeriodKind, day: LocalDate): void {
    this.day.set(day);
    void this.router.navigate(['/calendar', kind]);
  }
}
