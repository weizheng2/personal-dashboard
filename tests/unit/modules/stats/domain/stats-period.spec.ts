import { datesIn, statsPeriod } from '@modules/stats/domain/stats-period';
import { localDate } from '@shared/domain/local-date';

const TODAY = localDate('2026-12-30');

describe('statsPeriod', () => {
  it('should end yesterday and go back without gaps', () => {
    expect(statsPeriod('weeks', 0, TODAY)).toMatchObject({
      first: '2026-12-02',
      last: '2026-12-29',
      previous: { first: '2026-11-04', last: '2026-12-01' },
    });
    expect(statsPeriod('weeks', 1, TODAY)).toMatchObject({
      first: '2026-11-04',
      last: '2026-12-01',
    });
    expect(datesIn(statsPeriod('months', 3, TODAY))).toHaveLength(91);
  });

  it('should compare a year that is not over with the same days of the one before', () => {
    expect(statsPeriod('year', 0, localDate('2026-03-11'))).toMatchObject({
      first: '2026-01-01',
      last: '2026-03-10',
      isPartial: true,
      previous: { first: '2025-01-01', last: '2025-03-10' },
    });
  });

  it("should show whole years, and still the old one on New Year's Day", () => {
    const old = {
      first: '2026-01-01',
      last: '2026-12-31',
      isPartial: false,
      previous: { first: '2025-01-01', last: '2025-12-31' },
    };
    expect(statsPeriod('year', 0, localDate('2027-01-01'))).toMatchObject(old);
    expect(statsPeriod('year', 1, localDate('2027-01-02'))).toMatchObject(old);
  });
});
