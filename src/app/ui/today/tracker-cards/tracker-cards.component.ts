import { Component, computed, inject } from '@angular/core';
import { DayLogService } from '@application/today/day-log.service';
import { MOVE_TARGET, SLEEP_TARGET, WATER_TARGET } from '@domain/today/day-log';
import { formatWeekday } from '@ui/shared/format';

const CHART_HOURS = 12;

@Component({
  selector: 'app-tracker-cards',
  templateUrl: './tracker-cards.component.html',
  styleUrl: './tracker-cards.component.css',
})
export class TrackerCards {
  protected readonly service = inject(DayLogService);
  protected readonly log = this.service.log;

  protected readonly waterTarget = WATER_TARGET;
  protected readonly glasses = computed(() =>
    Array.from({ length: WATER_TARGET }, (_, index) => index < this.log().water),
  );

  protected readonly sleepTarget = (SLEEP_TARGET / CHART_HOURS) * 100;
  protected readonly nights = computed(() =>
    this.service.recent().map((log) => ({
      date: log.date,
      height: Math.min(100, (log.sleepHours / CHART_HOURS) * 100),
      label: `${formatWeekday(log.date)}: ${log.sleepHours || 'no'} hours`,
    })),
  );
  protected readonly nightsText = computed(() =>
    this.nights()
      .map((night) => night.label)
      .join(', '),
  );
  protected readonly sleepText = computed(() => {
    const logged = this.service.recent().filter((log) => log.sleepHours > 0);
    const total = logged.reduce((sum, log) => sum + log.sleepHours, 0);
    return logged.length === 0
      ? 'hours last night'
      : `hours, ${(total / logged.length).toFixed(1)} on average`;
  });

  protected readonly moveTarget = MOVE_TARGET;
  protected readonly moved = computed(() =>
    Math.min(100, (this.log().moveMinutes / MOVE_TARGET) * 100),
  );
}
