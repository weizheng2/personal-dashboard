import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BalanceArea } from '@modules/progress/domain/week-plan';
import { formatShortDate, lookOf, roundTo } from '@shared/ui/format';
import { StatsService } from '../../application/stats.service';
import { MIN_WEEKS } from '../../domain/area-trend';
import { smooth } from '../../domain/statistics';
import { StatsPeriod } from '../../domain/stats-period';
import { LineChart } from '../line-chart/line-chart.component';
import { describeChange, signed } from '../stats-text';

const MAX_RATING = 10;
/** In weeks. */
const YEAR_WINDOW = 4;

/** How each part of life is rated in the weekly reviews. */
@Component({
  selector: 'app-life-tab',
  imports: [LineChart, RouterLink],
  templateUrl: './life-tab.component.html',
  styleUrl: './life-tab.component.css',
})
export class LifeTab {
  private readonly service = inject(StatsService);

  readonly period = input.required<StatsPeriod>();

  protected readonly max = MAX_RATING;
  protected readonly minimum = MIN_WEEKS;
  protected readonly trends = computed(() => this.service.areas(this.period()));

  protected readonly areas = computed(() => {
    const { areas, mondays } = this.trends();
    return areas
      .filter(({ average }) => average !== null)
      .map(({ area, ratings, average, previous }, index) => ({
        area,
        name: nameOf(area),
        average: average?.toFixed(1),
        change: describeChange(average, previous, (rating) => rating.toFixed(1)),
        lines: [
          {
            values: this.period().kind === 'year' ? smooth(ratings, YEAR_WINDOW) : ratings,
            tone: (index % 4) + 1,
            look: 'area' as const,
          },
        ],
        texts: mondays.map(
          (monday, week) => `Week of ${formatShortDate(monday)}: ${ratings[week] ?? 'not rated'}`,
        ),
      }));
  });

  protected readonly rows = computed(() =>
    this.trends()
      .areas.filter(({ average }) => average !== null)
      .map(({ area, ratings, average, previous, happiness }) => {
        const rated = ratings.filter((rating) => rating !== null);
        return {
          area,
          name: nameOf(area),
          average: average?.toFixed(1),
          previous: previous?.toFixed(1) ?? '–',
          change: average === null || previous === null ? '–' : signed(average - previous, 1),
          look:
            average === null || previous === null
              ? 'muted'
              : lookOf(roundTo(average - previous, 1)),
          range: `${Math.min(...rated)} to ${Math.max(...rated)}`,
          happiness: happiness ? signed(happiness.r, 2) : '–',
          isClear: happiness?.isClear ?? false,
        };
      }),
  );
}

function nameOf(area: BalanceArea): string {
  return area.charAt(0).toUpperCase() + area.slice(1);
}
