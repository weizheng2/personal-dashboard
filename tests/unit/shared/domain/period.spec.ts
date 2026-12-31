import { localDate } from '@shared/domain/local-date';
import { daysOf, shiftPeriod, startOf } from '@shared/domain/period';

const TODAY = localDate('2026-12-30');

describe('periods', () => {
  it('should start on Monday, the first of the month or 1 January', () => {
    expect(startOf('week', TODAY)).toBe('2026-12-28');
    expect(startOf('month', TODAY)).toBe('2026-12-01');
    expect(startOf('year', TODAY)).toBe('2026-01-01');
  });

  it('should move across the end of a year', () => {
    expect(shiftPeriod('week', localDate('2026-12-28'), 1)).toBe('2027-01-04');
    expect(shiftPeriod('month', localDate('2026-12-01'), 1)).toBe('2027-01-01');
    expect(shiftPeriod('month', localDate('2027-01-01'), -1)).toBe('2026-12-01');
    expect(shiftPeriod('year', localDate('2026-01-01'), -1)).toBe('2025-01-01');
  });

  it('should have all the days', () => {
    expect(daysOf('week', localDate('2026-12-28')).at(-1)).toBe('2027-01-03');
    expect(daysOf('month', localDate('2024-02-01'))).toHaveLength(29);
    expect(daysOf('year', localDate('2026-01-01'))).toHaveLength(365);
  });
});
