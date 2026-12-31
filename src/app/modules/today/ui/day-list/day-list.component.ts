import { Component, computed, inject, input } from '@angular/core';
import { TodayService } from '../../application/today.service';
import { DayLog } from '../../domain/day-log';
import { formatNearDay } from '@shared/ui/format';

/** The score and recap of each day. */
@Component({
  selector: 'app-day-list',
  templateUrl: './day-list.component.html',
  styleUrl: './day-list.component.css',
})
export class DayList {
  private readonly today = inject(TodayService).today;

  readonly logs = input.required<readonly DayLog[]>();
  /** Shows only the first line of each recap. */
  readonly short = input(false);

  protected readonly days = computed(() =>
    this.logs().map((log) => ({ ...log, name: formatNearDay(log.date, this.today()) })),
  );
}
