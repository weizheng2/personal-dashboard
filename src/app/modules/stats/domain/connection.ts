import { Metric } from './metric';
import { correlate, Correlation, known, mean, Pair } from './statistics';

export interface Connection {
  readonly x: Metric;
  readonly y: Metric;
  /** `null` for a metric with itself, or when there is too little to go on. */
  readonly correlation: Correlation | null;
}

/** The days with much of something against the days with little of it. */
export interface Halves {
  /** What a day needs at least to be one of the high ones. */
  readonly from: number;
  readonly high: number;
  readonly low: number;
}

/** The value of one on each day with that of the other on the same day, or `lag` days later. */
export function pairsOf(x: Metric, y: Metric, lag: number): Pair[] {
  return x.values.flatMap((value, index): Pair[] => {
    const other = y.values[index + lag] ?? null;
    return value === null || other === null ? [] : [[value, other]];
  });
}

/** A row for each metric, with a connection to each metric. */
export function connectionGrid(metrics: readonly Metric[], lag: number): Connection[][] {
  return metrics.map((x) =>
    metrics.map((y) => ({ x, y, correlation: x === y ? null : correlate(pairsOf(x, y, lag)) })),
  );
}

/**
 * The clear ones, the strongest first. On the same day each pair is only there once, with the metric
 * that comes first as what follows, because that is the score.
 */
export function strongest(grid: readonly (readonly Connection[])[], lag: number): Connection[] {
  return grid
    .flatMap((row, index) => (lag === 0 ? row.slice(0, index) : row))
    .filter(({ correlation }) => correlation?.isClear)
    .sort((a, b) => strengthOf(b) - strengthOf(a));
}

export function compareHalves(pairs: readonly Pair[]): Halves | null {
  const values = [...new Set(pairs.map(([x]) => x))].sort((a, b) => a - b);
  const sorted = pairs.map(([x]) => x).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  // There have to be days below it as well.
  const from = median === values[0] ? values[1] : median;
  if (from === undefined) return null;
  const meanOf = (isHigh: boolean) =>
    mean(pairs.filter(([x]) => x >= from === isHigh).map(([, y]) => y));
  const [high, low] = [meanOf(true), meanOf(false)];
  return high === null || low === null ? null : { from, high, low };
}

export function hasData(metric: Metric): boolean {
  return known(metric.values).length > 0;
}

function strengthOf({ correlation }: Connection): number {
  return Math.abs(correlation?.r ?? 0);
}
