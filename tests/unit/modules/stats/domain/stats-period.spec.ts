import { datesIn, statsPeriod } from '@modules/stats/domain/stats-period';
import { localDate } from '@shared/domain/local-date';

describe('statsPeriod', () => {
  it.each([
    ['month', 0, '2026-08-01', '2026-08-10', '2026-07-01', '2026-07-10'],
    ['month', 1, '2026-07-01', '2026-07-31', '2026-06-01', '2026-06-30'],
    ['quarter', 0, '2026-07-01', '2026-08-10', '2026-04-01', '2026-05-11'],
    ['quarter', 3, '2025-10-01', '2025-12-31', '2025-07-01', '2025-09-30'],
    ['year', 0, '2026-01-01', '2026-08-10', '2025-01-01', '2025-08-10'],
    ['year', 1, '2025-01-01', '2025-12-31', '2024-01-01', '2024-12-31'],
  ] as const)('should find the %s %s back', (kind, back, first, last, before, beforeLast) => {
    expect(statsPeriod(kind, back, localDate('2026-08-11'))).toMatchObject({
      first,
      last,
      isPartial: back === 0,
      previous: { first: before, last: beforeLast },
    });
  });

  it('should still show what ended yesterday', () => {
    const period = statsPeriod('year', 0, localDate('2027-01-01'));
    expect(period).toMatchObject({ first: '2026-01-01', last: '2026-12-31', isPartial: false });
    expect(datesIn(period)).toHaveLength(365);
  });

  it('should compare with no more days than the month before has', () => {
    expect(statsPeriod('month', 0, localDate('2026-03-31')).previous.last).toBe('2026-02-28');
  });
});
