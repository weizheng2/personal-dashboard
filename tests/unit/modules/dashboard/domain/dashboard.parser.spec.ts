import { aDashboard, aGoal, aTracker, days, ticks } from '@tests/support/builders';
import { InvalidDashboardError, parseDashboard } from '@modules/dashboard/domain/dashboard.parser';
import { emptyDay } from '@modules/today/domain/day-log';
import { localDate } from '@shared/domain/local-date';
import { Status } from '@modules/trackers/domain/tracker';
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

  it('should drop the priorities of version 9, measure goals by their steps and keep the rest', () => {
    const { measure, ...goal } = aGoal();
    const old = {
      ...aDashboard(),
      version: 9,
      days: [{ date: '2026-12-30', priorities: [] }],
      goals: [{ ...goal, steps: measure.kind === 'steps' ? measure.steps : [] }],
    };
    expect(parseDashboard(old)).toEqual(aDashboard());
  });

  it('should drop the pictures of version 12', () => {
    const goals = aDashboard().goals.map((goal) => ({ ...goal, picture: 'garden' }));
    expect(parseDashboard({ ...aDashboard(), goals, version: 12 })).toEqual(aDashboard());
  });

  it('should put the focus of version 13 first, as Today did, and keep the hues', () => {
    const [a, b] = [
      aTracker({ id: 'a', tone: 1 }),
      aTracker({ id: 'b', tone: 2, status: 'focus' }),
    ];
    const old = [a, b].map((tracker) => ({ ...tracker, tone: undefined, place: undefined }));
    const upgraded = parseDashboard({ ...aDashboard(), trackers: old, version: 13 });
    expect(upgraded).toEqual(aDashboard({ trackers: [b, a] }));
  });

  it('should replace the widths of version 14 by places', () => {
    const trackers = [{ ...aTracker(), place: undefined, columns: 5 }];
    const old = { ...aDashboard(), trackers, version: 14 };
    expect(parseDashboard(old)).toEqual(aDashboard({ trackers: [aTracker()] }));
  });

  it('should keep the amounts that Today offered in version 15', () => {
    const upgraded = (unit: string, step: number, status: Status) => {
      const target = { kind: 'atLeast', amount: 20, unit, step };
      const trackers = [{ ...aTracker({ status }), target }];
      const goals = [{ ...aGoal(), whys: undefined }];
      const old = { ...aDashboard(), trackers, goals, todos: undefined, version: 15 };
      const parsed = parseDashboard(old);
      expect(parsed).toMatchObject({ goals: [aGoal()], todos: [] });
      return parsed.trackers[0]?.target;
    };
    expect(upgraded('min', 5, 'active')).toMatchObject({ steps: [5, 10, 30] });
    expect(upgraded('min', 15, 'focus')).toMatchObject({ steps: [5, 10, 30] });
    expect(upgraded('pages', 5, 'focus')).toMatchObject({ steps: [5, 20] });
    expect(upgraded('pages', 5, 'active')).toMatchObject({ steps: [5] });
  });

  it('should drop the whys of the habits in version 16', () => {
    const trackers = [{ ...aTracker(), why: 'Better sleep' }];
    expect(parseDashboard({ ...aDashboard(), trackers, version: 16 })).toEqual(
      aDashboard({ trackers: [aTracker()] }),
    );
  });

  it('should have no goal in focus yet in version 17', () => {
    const old = { ...aDashboard(), goalInFocus: undefined, version: 17 };
    expect(parseDashboard(old)).toEqual(aDashboard());
  });

  it('should only accept places on the grid', () => {
    const at = (column: number) =>
      aDashboard({ trackers: [aTracker({ place: { column, row: 0, columns: 4, rows: 5 } })] });
    expect(parseDashboard(at(8))).toEqual(at(8));
    expect(() => parseDashboard(at(12))).toThrow('place.column');
    expect(() => parseDashboard(at(1.5))).toThrow('whole number');
  });

  it('should add a layout for the phone to version 18, and replace that of version 19', () => {
    const upgraded = (version: number, phonePlace?: unknown) => {
      const trackers = aDashboard().trackers.map((tracker) => ({ ...tracker, phonePlace }));
      return parseDashboard({ ...aDashboard(), trackers, version });
    };
    expect(upgraded(18)).toEqual(aDashboard());
    expect(upgraded(19, { order: 1, isWide: true })).toEqual(aDashboard());
    expect(() => upgraded(20, { order: 1, isWide: true })).toThrow('phonePlace.column');
  });

  it('should know of no backup in version 20, and read the day of one after it', () => {
    const old = { ...aDashboard(), version: 20, backedUpOn: undefined };
    expect(parseDashboard(old)).toEqual(aDashboard());
    const backedUp = aDashboard({ backedUpOn: localDate('2026-12-20') });
    expect(parseDashboard(backedUp)).toEqual(backedUp);
    expect(() => parseDashboard({ ...aDashboard(), backedUpOn: 'soon' })).toThrow('backedUpOn');
  });

  it('should drop the events of version 11 and keep the rest', () => {
    const old = { ...aDashboard(), version: 11, events: [{ id: 'event-1', title: 'Swim' }] };
    expect(parseDashboard(old)).toEqual(aDashboard());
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
    ['another version', { ...aDashboard(), version: 99 }],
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
