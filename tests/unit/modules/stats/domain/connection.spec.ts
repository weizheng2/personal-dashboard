import {
  compareHalves,
  connectionGrid,
  pairsOf,
  strongest,
} from '@modules/stats/domain/connection';
import { Metric, trackerMetric } from '@modules/stats/domain/metric';
import { aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';

const aMetric = (id: string, values: readonly (number | null)[]): Metric => ({
  id,
  name: id,
  kind: 'amount',
  unit: 'hours',
  values,
});
const count = Array.from({ length: 30 }, (_, index) => index);

describe('pairsOf', () => {
  it('should compare the same day or the next one, without unknown days', () => {
    const [x, y] = [aMetric('x', [1, 2, null, 4]), aMetric('y', [5, null, 7, 8])];
    expect(pairsOf(x, y, 0)).toEqual([
      [1, 5],
      [4, 8],
    ]);
    expect(pairsOf(x, y, 1)).toEqual([[2, 7]]);
  });
});

describe('strongest', () => {
  const metrics = [
    aMetric('score', count),
    aMetric('sleep', count),
    aMetric(
      'noise',
      count.map((index) => index % 2),
    ),
  ];

  it('should list each pair once, with the first metric as what follows', () => {
    const found = strongest(connectionGrid(metrics, 0), 0);
    expect(found.map(({ x, y }) => [x.id, y.id])).toEqual([['sleep', 'score']]);
  });

  it('should keep both directions for the next day', () => {
    const found = strongest(connectionGrid(metrics, 1), 1);
    expect(found.map(({ x, y }) => [x.id, y.id])).toEqual([
      ['score', 'sleep'],
      ['sleep', 'score'],
    ]);
  });
});

describe('compareHalves', () => {
  it('should split at the median', () => {
    expect(
      compareHalves([
        [5, 3],
        [6, 4],
        [7, 8],
        [8, 10],
      ]),
    ).toEqual({ from: 7, high: 9, low: 3.5 });
  });

  it('should split ticks into done and not done', () => {
    expect(
      compareHalves([
        [0, 4],
        [0, 6],
        [0, 5],
        [1, 9],
      ]),
    ).toEqual({ from: 1, high: 9, low: 5 });
    expect(compareHalves([[1, 9]])).toBeNull();
  });
});

describe('trackerMetric', () => {
  const dates = daysFrom('2026-12-26', '2026-12-29');

  it('should count a day without a tick as zero from the first one on', () => {
    const tracker = aTracker({ entries: ticks(days('2026-12-27', '2026-12-29')) });
    expect(trackerMetric(tracker, dates).values).toEqual([null, 1, 0, 1]);
  });

  it('should not know a daily amount that was not logged, and add up categories', () => {
    const date = localDate('2026-12-27');
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 7, unit: 'hours', steps: [1] },
      categories: [{ id: 'nap', name: 'Nap' }],
      entries: [
        { date, categoryId: null, amount: 6 },
        { date, categoryId: 'nap', amount: 1 },
      ],
    });
    expect(trackerMetric(tracker, dates).values).toEqual([null, 7, null, null]);
    const weekly = { ...tracker, schedule: { kind: 'weekly', timesPerWeek: 3 } as const };
    expect(trackerMetric(weekly, dates).values).toEqual([null, 7, 0, 0]);
  });
});
