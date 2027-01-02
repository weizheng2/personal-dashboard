import { Component, computed, inject } from '@angular/core';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { TodayService } from '../../application/today.service';
import { quoteOn } from '../../domain/quote';
import { formatDayAndMonth, formatWeekday } from '@shared/ui/format';

/** The day at a glance: its name and a quote. */
@Component({
  selector: 'app-day-header',
  host: { class: 'card' },
  templateUrl: './day-header.component.html',
  styleUrl: './day-header.component.css',
})
export class DayHeader {
  private readonly today = inject(TodayService).today;
  private readonly appearance = inject(AppearanceService);

  protected readonly weekday = computed(() => formatWeekday(this.today()));
  protected readonly date = computed(() => formatDayAndMonth(this.today()));

  protected readonly picture = this.appearance.artwork;
  protected readonly quote = computed(() => quoteOn(this.today()));
}
