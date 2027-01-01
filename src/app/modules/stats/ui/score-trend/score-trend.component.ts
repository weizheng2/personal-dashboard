import { Component, computed, input } from '@angular/core';
import { MAX_SCORE } from '@modules/today/domain/day-log';
import { formatPercent, formatShortDay } from '@shared/ui/format';
import { Stats } from '../../domain/stats';
import { ChartLine, LineChart } from '../line-chart/line-chart.component';

/** How the days felt and how much was kept, smoothed and on one scale. */
@Component({
  selector: 'app-score-trend',
  imports: [LineChart],
  host: { class: 'card' },
  templateUrl: './score-trend.component.html',
  styleUrl: './score-trend.component.css',
})
export class ScoreTrend {
  readonly stats = input.required<Stats>();

  protected readonly max = MAX_SCORE;
  protected readonly lines = computed((): ChartLine[] => {
    const { score, shares } = this.stats().trends;
    const kept = shares.map((share) => (share === null ? null : share * MAX_SCORE));
    return [
      { values: score, look: 'area' },
      { values: kept, tone: 2 },
    ];
  });
  protected readonly texts = computed(() => {
    const { dates, score, shares } = this.stats();
    return dates.map((date, index) => {
      const value = score.values[index] ?? null;
      const felt = value === null ? 'no score' : `score ${value}`;
      return `${formatShortDay(date)}: ${felt}, ${formatPercent(shares[index] ?? null)} of habits done`;
    });
  });
}
