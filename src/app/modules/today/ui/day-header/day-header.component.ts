import { Component, computed, inject } from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { TodayService } from '../../application/today.service';
import { quoteOn } from '../../domain/quote';
import { daysBetween, localDate } from '@shared/domain/local-date';
import { formatDayAndMonth, formatWeekday } from '@shared/ui/format';

const FIRST_DAY = localDate('2026-01-01');

/** The day at a glance: how far it is, what is left and one reason why. */
@Component({
  selector: 'app-day-header',
  host: { class: 'card' },
  templateUrl: './day-header.component.html',
  styleUrl: './day-header.component.css',
})
export class DayHeader {
  private readonly trackersService = inject(TrackersService);
  private readonly today = inject(TodayService).today;
  private readonly appearance = inject(AppearanceService);

  protected readonly weekday = computed(() => formatWeekday(this.today()));
  protected readonly date = computed(() => formatDayAndMonth(this.today()));

  protected readonly picture = this.appearance.artwork;
  protected readonly quote = computed(() => quoteOn(this.today()));

  protected readonly progress = this.trackersService.progress;
  protected readonly beads = computed(() => {
    const { done, total } = this.progress();
    return Array.from({ length: total }, (_, index) => index < done);
  });
  protected readonly left = computed(() =>
    this.progress()
      .open.map((tracker) => tracker.name)
      .join(', '),
  );

  /** Another one each day, in turn. */
  protected readonly why = computed(() => {
    const trackers = this.trackersService.current().filter((tracker) => tracker.why);
    const day = Math.abs(daysBetween(FIRST_DAY, this.today()));
    return trackers[day % trackers.length] ?? null;
  });
}
