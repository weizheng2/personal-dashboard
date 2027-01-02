import { aDashboard, aGoal, aTracker, days, ticks } from '@tests/support/builders';
import { InvalidDashboardError, parseDashboard } from '@modules/dashboard/domain/dashboard.parser';
import { emptyDay } from '@modules/today/domain/day-log';
import { localDate } from '@shared/domain/local-date';
import { UNRATED } from '@modules/progress/domain/week-plan';

describe('parseDashboard', () => {
  it('should return an equal dashboard after a JSON round trip', () => {
    const dashboard = aDashboard({
      trackers: [
        aTracker({
          entries: ticks(days('2026-12-30')),
          phonePlace: { column: 6, row: 0, columns: 6, rows: 1 },
        }),
        aTracker({
          id: 'measured',
          target: { kind: 'atMost', amount: 2, unit: 'cups', steps: [0.5] },
          entries: [{ date: localDate('2026-12-30'), amount: 1.5 }],
        }),
      ],
      goals: [aGoal({ whys: ['It is green', 'Green calms'] })],
      goalInFocus: 'goal-1',
      todos: [
        { id: 'a', text: 'Buy soil', doneOn: null },
        { id: 'b', text: 'Call home', doneOn: localDate('2026-12-30') },
      ],
      days: [
        { date: localDate('2026-12-29'), score: 7, recap: 'Good' },
        emptyDay(localDate('2026-12-30')),
      ],
      weeks: [{ monday: localDate('2026-12-28'), balance: UNRATED }],
    });
    expect(parseDashboard(JSON.parse(JSON.stringify(dashboard)))).toEqual(dashboard);
  });

  it('should only accept places on the grid', () => {
    const at = (column: number) =>
      aDashboard({ trackers: [aTracker({ place: { column, row: 0, columns: 4, rows: 5 } })] });
    expect(parseDashboard(at(8))).toEqual(at(8));
    expect(() => parseDashboard(at(12))).toThrow('place.column');
    expect(() => parseDashboard(at(1.5))).toThrow('whole number');
  });

  it('should read the day of the last backup', () => {
    const backedUp = aDashboard({ backedUpOn: localDate('2026-12-20') });
    expect(parseDashboard(backedUp)).toEqual(backedUp);
    expect(() => parseDashboard({ ...aDashboard(), backedUpOn: 'soon' })).toThrow('backedUpOn');
  });

  it('should sort entries and drop unknown properties', () => {
    const [late, early] = ticks(days('2026-12-30', '2026-12-01'));
    const tracker = { ...aTracker(), extra: 1, entries: [late, early] };
    const parsed = parseDashboard({ ...aDashboard(), trackers: [tracker] });
    expect(parsed.trackers).toEqual([
      aTracker({ entries: ticks(days('2026-12-01', '2026-12-30')) }),
    ]);
  });

  it.each([
    ['null', null],
    ['a list', []],
    ['a newer version', { ...aDashboard(), version: 99 }],
    ['an older version', { ...aDashboard(), version: 21 }],
    ['an unknown theme', { ...aDashboard(), theme: 'sepia' }],
    ['missing trackers', { ...aDashboard(), trackers: undefined }],
    [
      'a score out of range',
      aDashboard({ days: [{ ...emptyDay(localDate('2026-12-30')), score: 11 }] }),
    ],
    ['an empty name', aDashboard({ trackers: [aTracker({ name: ' ' })] })],
    [
      'an impossible day',
      {
        ...aDashboard(),
        trackers: [{ ...aTracker(), entries: [{ date: '2027-02-30', amount: 1 }] }],
      },
    ],
    [
      'a target of zero',
      aDashboard({ trackers: [aTracker({ schedule: { kind: 'weekly', timesPerWeek: 0 } })] }),
    ],
    [
      'a click that adds nothing',
      aDashboard({
        trackers: [aTracker({ target: { kind: 'atLeast', amount: 1, unit: 'min', steps: [0] } })],
      }),
    ],
    [
      'the same entry twice',
      aDashboard({ trackers: [aTracker({ entries: ticks(days('2026-12-30', '2026-12-30')) })] }),
    ],
    [
      'a week that starts on a Tuesday',
      aDashboard({ weeks: [{ monday: localDate('2026-12-29'), balance: UNRATED }] }),
    ],
    [
      'the same day twice',
      aDashboard({
        days: [emptyDay(localDate('2026-12-30')), emptyDay(localDate('2026-12-30'))],
      }),
    ],
    ['repeated ids', aDashboard({ goals: [aGoal(), aGoal()] })],
  ])('should reject %s', (_, value) => {
    expect(() => parseDashboard(value)).toThrow(InvalidDashboardError);
  });
});
