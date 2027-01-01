import { Component, computed, input } from '@angular/core';
import { formatPercent } from '@shared/ui/format';
import { extremes, weekdayMeans } from '../../domain/weekday';
import { Stats } from '../../domain/stats';
import { LONG_WEEKDAYS, WEEKDAYS } from '../stats-text';

/** How much was kept on each day of the week, with the best one in the accent. */
@Component({
  selector: 'app-weekday-bars',
  host: { class: 'card' },
  templateUrl: './weekday-bars.component.html',
  styleUrl: './weekday-bars.component.css',
})
export class WeekdayBars {
  readonly stats = input.required<Stats>();

  private readonly means = computed(() => weekdayMeans(this.stats().dates, this.stats().shares));
  private readonly extremes = computed(() => extremes(this.means()));
  protected readonly bars = computed(() =>
    this.means().map((mean, index) => ({
      name: WEEKDAYS[index],
      percent: (mean ?? 0) * 100,
      text: formatPercent(mean),
      isBest: index === this.extremes()?.best,
    })),
  );
  protected readonly text = computed(() => {
    const extremes = this.extremes();
    return extremes === null
      ? 'Every day is about the same'
      : `${LONG_WEEKDAYS[extremes.best]} is the strongest and ${LONG_WEEKDAYS[extremes.worst]} the weakest`;
  });
}
