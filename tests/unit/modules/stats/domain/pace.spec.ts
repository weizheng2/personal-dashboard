import { Goal } from '@modules/goals/domain/goal';
import { goalPace } from '@modules/stats/domain/pace';
import { StatsPeriod } from '@modules/stats/domain/stats-period';
import { LocalDate, localDate } from '@shared/domain/local-date';
import { aGoal, aTracker, daysFrom } from '@tests/support/builders';

const TODAY = localDate('2026-12-30');
const FOUR_WEEKS: StatsPeriod = {
  kind: 'month',
  first: localDate('2026-12-02'),
  last: localDate('2026-12-29'),
  previous: { first: localDate('2026-11-04'), last: localDate('2026-12-01') },
  isPartial: false,
};
/** An hour a day for the 20 days before today. */
const tracker = aTracker({
  target: { kind: 'atLeast', amount: 1, unit: 'hours', steps: [1] },
  entries: daysFrom('2026-12-10', '2026-12-29').map((date) => ({
    date,
    categoryId: null,
    amount: 1,
  })),
});

function hoursGoal(amount: number, due: LocalDate | null): Goal {
  return aGoal({
    due,
    measure: {
      kind: 'habits',
      trackerIds: [tracker.id],
      amount,
      from: localDate('2026-12-10'),
    },
  });
}

describe('goalPace', () => {
  it.each([
    ['onTrack', '2027-01-09'],
    ['behind', '2027-01-08'],
    ['late', '2026-12-29'],
  ])('should be %s when it is due on %s', (status, due) => {
    const pace = goalPace(hoursGoal(30, localDate(due)), [tracker], FOUR_WEEKS, TODAY);
    expect(pace).toMatchObject({ perWeek: 7, finish: '2027-01-09', status });
  });

  it('should tell how much a week it takes', () => {
    const pace = goalPace(hoursGoal(34, localDate('2027-01-13')), [tracker], FOUR_WEEKS, TODAY);
    expect(pace).toMatchObject({ needed: 7, daysLeft: 14, unit: 'hours' });
    expect(pace.totals).toHaveLength(21);
    expect(pace.totals.at(-1)).toEqual({ date: TODAY, total: 20 });
  });

  it('should only look at the chosen time for the pace', () => {
    const lastWeek = { first: localDate('2026-12-23'), last: localDate('2026-12-29') };
    const slow = { ...tracker, entries: tracker.entries.slice(0, 13) };
    const pace = goalPace(hoursGoal(30, localDate('2027-01-09')), [slow], lastWeek, TODAY);
    expect(pace).toMatchObject({ perWeek: 0, finish: null, status: 'behind' });
  });

  it('should not guess a pace for steps', () => {
    const pace = goalPace(aGoal({ due: localDate('2027-01-13') }), [], FOUR_WEEKS, TODAY);
    expect(pace).toMatchObject({ perWeek: null, needed: 0.5, finish: null, status: 'open' });
  });

  it('should be done when it is', () => {
    expect(goalPace(hoursGoal(20, null), [tracker], FOUR_WEEKS, TODAY).status).toBe('done');
  });
});
