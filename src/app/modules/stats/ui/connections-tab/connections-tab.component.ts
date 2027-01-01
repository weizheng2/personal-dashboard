import { Component, computed, input, signal } from '@angular/core';
import { compareHalves, connectionGrid, pairsOf, strongest } from '../../domain/connection';
import { Metric } from '../../domain/metric';
import { MIN_PAIRS } from '../../domain/statistics';
import { metricsOf, Stats } from '../../domain/stats';
import { ScatterPlot } from '../scatter-plot/scatter-plot.component';
import { describeConnection, describeStrength, describeValue, signed } from '../stats-text';

const LISTED = 6;

/** How every habit and the score move together, from -1 to 1. Choosing two shows their days. */
@Component({
  selector: 'app-connections-tab',
  imports: [ScatterPlot],
  templateUrl: './connections-tab.component.html',
  styleUrl: './connections-tab.component.css',
})
export class ConnectionsTab {
  readonly stats = input.required<Stats>();

  protected readonly minimum = MIN_PAIRS;
  protected readonly lags = [
    { lag: 0, label: 'Same day' },
    { lag: 1, label: 'Next day' },
  ] as const;
  protected readonly lag = signal<0 | 1>(0);
  private readonly picked = signal<{ x: string; y: string } | null>(null);

  protected readonly metrics = computed(() => metricsOf(this.stats()));
  private readonly grid = computed(() => connectionGrid(this.metrics(), this.lag()));
  private readonly found = computed(() => strongest(this.grid(), this.lag()));

  /** The two that were picked, or the strongest two. */
  private readonly chosen = computed(() => {
    const picked = this.picked();
    const all = this.grid().flat();
    return (
      all.find(({ x, y }) => x !== y && x.id === picked?.x && y.id === picked.y) ??
      this.found()[0] ??
      all.find(({ x, y }) => x !== y) ??
      null
    );
  });

  protected readonly rows = computed(() => {
    const chosen = this.chosen();
    return this.grid().map((row, index) => ({
      metric: this.metrics()[index],
      cells: row.map(({ x, y, correlation }) => ({
        x,
        y,
        isSelf: x === y,
        text: correlation === null ? '–' : signed(correlation.r, 2),
        label: `${x.name} and ${y.name}: ${
          correlation === null ? 'not enough days' : signed(correlation.r, 2)
        }`,
        strength: correlation?.isClear ? Math.abs(correlation.r) * 100 : 0,
        isClear: correlation?.isClear ?? false,
        isNegative: (correlation?.r ?? 0) < 0,
        isChosen: x === chosen?.x && y === chosen.y,
      })),
    }));
  });

  protected readonly listed = computed(() =>
    this.found()
      .slice(0, LISTED)
      .map(({ x, y, correlation }) => {
        const r = correlation?.r ?? 0;
        return {
          x,
          y,
          text: describeConnection(x.name, y.name, r, this.lag()),
          value: signed(r, 2),
          percent: Math.abs(r) * 100,
          isNegative: r < 0,
        };
      }),
  );

  protected readonly detail = computed(() => {
    const chosen = this.chosen();
    if (!chosen) return null;
    const { x, y, correlation } = chosen;
    const pairs = pairsOf(x, y, this.lag());
    const halves = correlation && compareHalves(pairs);
    const top = halves ? Math.max(halves.high, halves.low) : 0;
    const from = halves ? describeValue(x, halves.from) : '';
    const isTick = x.kind === 'tick';
    return {
      x,
      y,
      pairs,
      title: `${x.name} and ${y.name}`,
      value: correlation ? signed(correlation.r, 2) : '–',
      text: !correlation
        ? `Needs at least ${MIN_PAIRS} days with both, and has ${pairs.length}`
        : correlation.isClear
          ? describeConnection(x.name, y.name, correlation.r, this.lag())
          : 'No clear connection. This could well be chance',
      days: correlation ? `${describeStrength(correlation.r)}, over ${correlation.count} days` : '',
      halves: halves
        ? [
            { label: isTick ? 'Done' : `${from} or more`, value: halves.high },
            { label: isTick ? 'Not done' : `Less than ${from}`, value: halves.low },
          ].map(({ label, value }) => ({
            label,
            text: describeValue(y, value),
            percent: top === 0 ? 0 : (value / top) * 100,
          }))
        : [],
    };
  });

  protected pick(x: Metric, y: Metric): void {
    this.picked.set({ x: x.id, y: y.id });
  }
}
