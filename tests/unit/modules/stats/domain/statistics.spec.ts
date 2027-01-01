import { correlate, fitLine, MIN_PAIRS, Pair, smooth } from '@modules/stats/domain/statistics';

const pairsOf = (count: number, y: (x: number) => number): Pair[] =>
  Array.from({ length: count }, (_, x) => [x, y(x)]);

describe('correlate', () => {
  it.each([
    ['rise together', (x: number) => 2 * x + 1, 1],
    ['move in opposite directions', (x: number) => 50 - x, -1],
  ])('should be %s', (_, y, expected) => {
    const result = correlate(pairsOf(30, y));
    expect(result?.r).toBeCloseTo(expected);
    expect(result).toMatchObject({ count: 30, isClear: true });
  });

  it('should match a result worked out by hand', () => {
    const pairs: Pair[] = [
      [1, 2],
      [2, 1],
      [3, 4],
      [4, 3],
      [5, 5],
    ];
    expect(correlate(pairs, 5)?.r).toBeCloseTo(0.8);
  });

  it('should call a weak link unclear', () => {
    const result = correlate(pairsOf(30, (x) => x % 2));
    expect(Math.abs(result?.r ?? 1)).toBeLessThan(0.1);
    expect(result?.isClear).toBe(false);
  });

  it('should say nothing with too few days or when one never changes', () => {
    expect(correlate(pairsOf(MIN_PAIRS - 1, (x) => x))).toBeNull();
    expect(correlate(pairsOf(30, () => 4))).toBeNull();
  });
});

describe('fitLine', () => {
  it('should follow points on a line', () => {
    expect(fitLine(pairsOf(5, (x) => 3 * x - 2))(10)).toBeCloseTo(28);
  });
});

describe('smooth', () => {
  it('should average the last values without the gaps', () => {
    expect(smooth([2, 4, null, 9], 3)).toEqual([2, 3, 3, 6.5]);
  });

  it('should leave a gap where too little is known', () => {
    expect(smooth([null, null, null, 6], 3)).toEqual([null, null, null, 6]);
    expect(smooth([1, null, null, null], 3)[3]).toBeNull();
  });
});
