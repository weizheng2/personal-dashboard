import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BalanceArea } from '@modules/progress/domain/week-plan';
import { formatShortDate, lookOf, roundTo } from '@shared/ui/format';
import { StatsService } from '../../application/stats.service';
import { MIN_WEEKS } from '../../domain/area-trend';
import { smooth } from '../../domain/statistics';
import { StatsPeriod } from '../../domain/stats-period';
import { ChartLine, LineChart } from '../line-chart/line-chart.component';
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

  /** Starts with the one that the table compares the others with. */
  protected readonly chosen = signal<BalanceArea | 'all'>('happiness');

  /** The part whose name is pointed at, which stands out from all together. */
  protected readonly named = signal<BalanceArea | null>(null);
  /** The week that is pointed at in the graph. */
  protected readonly week = signal<number | null>(null);

  protected readonly areas = computed(() => {
    const { areas, mondays } = this.trends();
    return areas
      .filter(({ average }) => average !== null)
      .map(({ area, ratings, average, previous }) => ({
        area,
        ratings,
        name: nameOf(area),
        average: average?.toFixed(1),
        change: describeChange(average, previous, (rating) => rating.toFixed(1)),
        values: this.period().kind === 'year' ? smooth(ratings, YEAR_WINDOW) : ratings,
        texts: mondays.map(
          (monday, week) => `Week of ${formatShortDate(monday)}: ${ratings[week] ?? 'not rated'}`,
        ),
      }));
  });
  /** One part, or all of them. Another part when the chosen one wasn't rated in this time. */
  protected readonly shown = computed(() => {
    const areas = this.areas();
    const chosen = this.chosen();
    const named = this.named();
    if (chosen === 'all' && areas.length > 0) {
      return {
        id: chosen,
        name: 'All together',
        note: 'The list has the averages, or the ratings of the week you point at',
        average: null,
        // The one that stands out comes last, which draws it over the others.
        lines: [...areas]
          .sort((a, b) => Number(a.area === named) - Number(b.area === named))
          .map(({ area, values }): ChartLine => {
            if (named === null) return { values, tone: area };
            return { values, tone: area, look: area === named ? 'strong' : 'faded' };
          }),
        texts: this.trends().mondays.map((monday) => `Week of ${formatShortDate(monday)}`),
      };
    }
    const part =
      areas.find(({ area }) => area === chosen) ??
      areas.find(({ area }) => area === 'happiness') ??
      areas[0];
    if (!part) return null;
    const line: ChartLine = { values: part.values, tone: part.area, look: 'area' };
    return {
      id: part.area,
      name: part.name,
      note: part.change,
      average: part.average,
      lines: [line],
      texts: part.texts,
    };
  });
  /** What to choose from, which is also the legend of all together. */
  protected readonly choices = computed(() => {
    const week = this.week();
    return this.areas().map(({ area, name, average, ratings }) => ({
      area,
      name,
      value: week === null ? average : (ratings[week] ?? '–'),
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
