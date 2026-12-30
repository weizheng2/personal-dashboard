import {
  addDays,
  daysBetween,
  isLocalDate,
  localDate,
  startOfWeek,
  toLocalDate,
} from '@shared/domain/local-date';

describe('LocalDate', () => {
  it('should accept only real calendar days', () => {
    expect(isLocalDate('2028-02-29')).toBe(true);
    for (const value of [
      '2027-02-29',
      '2027-02-31',
      '2027-13-01',
      '2027-1-1',
      '',
      null,
      20270101,
    ]) {
      expect(isLocalDate(value)).toBe(false);
    }
    expect(() => localDate('2027-02-30')).toThrow();
  });

  it('should use the device calendar from the first to the last minute of a day', () => {
    expect(toLocalDate(new Date(2027, 2, 28, 0, 0))).toBe('2027-03-28');
    expect(toLocalDate(new Date(2027, 2, 28, 23, 59))).toBe('2027-03-28');
    expect(toLocalDate(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
  });

  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2027-01-01', -1, '2026-12-31'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-02-28', 1, '2027-03-01'],
  ])('should move %s by %i to %s', (from, amount, expected) => {
    expect(addDays(localDate(from), amount)).toBe(expected);
  });

  it.each([
    ['spring in Europe', '2027-03-27', '2027-03-29'],
    ['autumn in Europe', '2027-10-30', '2027-11-01'],
    ['spring in the US', '2027-03-13', '2027-03-15'],
  ])('should count whole days across the clock change in %s', (_, from, to) => {
    expect(addDays(localDate(from), 2)).toBe(to);
    expect(daysBetween(localDate(from), localDate(to))).toBe(2);
  });

  it.each([
    ['a Monday', '2026-12-28', '2026-12-28'],
    ['a Sunday', '2027-01-03', '2026-12-28'],
    ['a week across two years', '2027-01-01', '2026-12-28'],
    ['a leap day', '2028-02-29', '2028-02-28'],
  ])('should start the week on Monday for %s', (_, day, monday) => {
    expect(startOfWeek(localDate(day))).toBe(monday);
  });
});
