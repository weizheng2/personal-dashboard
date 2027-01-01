import { Component, computed, input } from '@angular/core';
import { Metric } from '../../domain/metric';
import { fitLine, Pair } from '../../domain/statistics';
import { describeValue } from '../stats-text';

/** A dot for each day, with the line that follows them best. */
@Component({
  selector: 'app-scatter-plot',
  templateUrl: './scatter-plot.component.html',
  styleUrl: './scatter-plot.component.css',
})
export class ScatterPlot {
  readonly x = input.required<Metric>();
  readonly y = input.required<Metric>();
  readonly pairs = input.required<readonly Pair[]>();

  private readonly xs = computed(() => rangeOf(this.pairs().map(([x]) => x)));
  private readonly ys = computed(() => rangeOf(this.pairs().map(([, y]) => y)));

  protected readonly label = computed(
    () => `${this.pairs().length} days, by ${this.x().name} and ${this.y().name}`,
  );
  /** Each dot is a line without length, which keeps it round when the graph is stretched. */
  protected readonly dots = computed(() =>
    this.pairs()
      .map(([x, y]) => `M${this.xs().place(x)} ${100 - this.ys().place(y)}h0`)
      .join(''),
  );
  protected readonly line = computed(() => {
    const fit = fitLine(this.pairs());
    const end = (x: number) => `${this.xs().place(x)} ${100 - this.ys().place(fit(x))}`;
    return `M${end(this.xs().low)}L${end(this.xs().high)}`;
  });
  protected readonly scale = computed(() => ({
    left: describeValue(this.x(), this.xs().low),
    right: describeValue(this.x(), this.xs().high),
    top: describeValue(this.y(), this.ys().high),
    bottom: describeValue(this.y(), this.ys().low),
  }));
}

function rangeOf(values: readonly number[]) {
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const span = high - low || 1;
  return { low, high, place: (value: number) => ((value - low) / span) * 100 };
}
