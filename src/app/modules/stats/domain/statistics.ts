/** Fewer days than this say more about chance than about a habit. */
export const MIN_PAIRS = 20;

export type Pair = readonly [x: number, y: number];

export interface Correlation {
  /** From -1, when one falls as the other rises, to 1, when they rise together (Pearson). */
  readonly r: number;
  readonly count: number;
  /** Whether chance alone would rarely give a link this strong. */
  readonly isClear: boolean;
}

export function mean(values: readonly number[]): number | null {
  return values.length === 0 ? null : sum(values) / values.length;
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function known(values: readonly (number | null)[]): number[] {
  return values.filter((value) => value !== null);
}

/** `null` when there is too little to go on, or when one of the two never changes. */
export function correlate(pairs: readonly Pair[], minimum = MIN_PAIRS): Correlation | null {
  if (pairs.length < minimum) return null;
  const { xx, yy, xy } = spread(pairs);
  if (xx === 0 || yy === 0) return null;
  const r = Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
  // About the 5% level of a t test.
  return { r, count: pairs.length, isClear: Math.abs(r) >= 2 / Math.sqrt(pairs.length) };
}

/** The straight line closest to the points. */
export function fitLine(pairs: readonly Pair[]): (x: number) => number {
  const { xx, xy, meanX, meanY } = spread(pairs);
  const slope = xx === 0 ? 0 : xy / xx;
  return (x) => meanY + slope * (x - meanX);
}

/** The mean of each value and the ones before it, without the gaps. */
export function smooth(values: readonly (number | null)[], window: number): (number | null)[] {
  return values.map((_, index) => {
    const recent = known(values.slice(Math.max(0, index - window + 1), index + 1));
    return recent.length * 3 < Math.min(window, index + 1) ? null : mean(recent);
  });
}

function spread(pairs: readonly Pair[]) {
  const meanX = mean(pairs.map(([x]) => x)) ?? 0;
  const meanY = mean(pairs.map(([, y]) => y)) ?? 0;
  return {
    meanX,
    meanY,
    xx: sum(pairs.map(([x]) => (x - meanX) ** 2)),
    yy: sum(pairs.map(([, y]) => (y - meanY) ** 2)),
    xy: sum(pairs.map(([x, y]) => (x - meanX) * (y - meanY))),
  };
}
