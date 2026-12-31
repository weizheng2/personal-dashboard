import { aDashboard, aGoal, aHabit, anEvent, days } from '@tests/support/builders';
import { InvalidDashboardError, parseDashboard } from '@modules/dashboard/domain/dashboard.parser';
import { emptyDay } from '@modules/today/domain/day-log';
import { localDate } from '@shared/domain/local-date';
import { UNRATED } from '@modules/week/domain/week-plan';

const OLD_BALANCE = {
  health: 1,
  mind: 2,
  work: 3,
  money: 4,
  home: 5,
  people: 6,
  fun: 7,
  learning: 8,
};
const UPGRADED_BALANCE = {
  career: 3,
  health: 1,
  skills: 8,
  social: 6,
  love: 0,
  experiences: 7,
  finance: 4,
  happiness: 0,
};

describe('parseDashboard', () => {
  it('should return an equal dashboard after a JSON round trip', () => {
    const dashboard = aDashboard({
      habits: [aHabit({ completedDays: days('2026-12-30') })],
      events: [anEvent(), anEvent({ id: 'all-day', start: null })],
      days: [emptyDay(localDate('2026-12-30'))],
      weeks: [{ monday: localDate('2026-12-28'), balance: UNRATED }],
    });
    expect(parseDashboard(JSON.parse(JSON.stringify(dashboard)))).toEqual(dashboard);
  });

  it('should upgrade version 1, which only had habits and goals', () => {
    const { habits, goals } = aDashboard();
    const { due, ...goal } = aGoal();
    const stored = {
      version: 1,
      theme: 'dark',
      habits: habits.map((habit) => ({ ...habit, color: 'blue' })),
      goals: [goal],
    };
    expect(due).toBeNull();
    expect(parseDashboard(stored)).toEqual(aDashboard({ theme: 'dark', habits, goals }));
  });

  it('should upgrade version 2, which had a focus for each week', () => {
    const monday = localDate('2026-12-28');
    const stored = {
      ...aDashboard(),
      version: 2,
      weeks: [{ monday, balance: OLD_BALANCE, focus: 'Rest' }],
    };
    expect(parseDashboard(stored)).toEqual(
      aDashboard({ weeks: [{ monday, balance: UPGRADED_BALANCE }] }),
    );
  });

  it('should upgrade version 3, which had notes', () => {
    const stored = {
      ...aDashboard(),
      version: 3,
      notes: [{ id: 'note-1', title: '', text: 'Hello' }],
    };
    expect(parseDashboard(stored)).toEqual(aDashboard());
  });

  it('should upgrade version 4, which rated other parts of life', () => {
    const monday = localDate('2026-12-28');
    const stored = { ...aDashboard(), version: 4, weeks: [{ monday, balance: OLD_BALANCE }] };
    expect(parseDashboard(stored)).toEqual(
      aDashboard({ weeks: [{ monday, balance: UPGRADED_BALANCE }] }),
    );
  });

  it('should upgrade version 5, where events were ticked', () => {
    const { skippedDays, until, ...event } = anEvent({ repeat: 'daily' });
    const stored = {
      ...aDashboard(),
      version: 5,
      events: [{ ...event, doneDays: ['2026-12-30'] }],
    };
    expect([skippedDays, until]).toEqual([[], null]);
    expect(parseDashboard(stored)).toEqual(aDashboard({ events: [anEvent({ repeat: 'daily' })] }));
  });

  it('should upgrade version 6, where events had no last day', () => {
    const { until, ...event } = anEvent({ skippedDays: days('2026-12-30') });
    expect(until).toBeNull();
    expect(parseDashboard({ ...aDashboard(), version: 6, events: [event] })).toEqual(
      aDashboard({ events: [anEvent({ skippedDays: days('2026-12-30') })] }),
    );
  });

  it('should upgrade version 7, which had tasks', () => {
    const stored = { ...aDashboard(), version: 7, tasks: [{ id: 'task-1' }] };
    expect(parseDashboard(stored)).toEqual(aDashboard());
  });

  it('should sort days, remove repeated ones and drop unknown properties', () => {
    const habit = {
      ...aHabit(),
      extra: 1,
      completedDays: ['2026-12-30', '2026-12-01', '2026-12-30'],
    };
    const parsed = parseDashboard({ ...aDashboard(), habits: [habit] });
    expect(parsed.habits).toEqual([aHabit({ completedDays: days('2026-12-01', '2026-12-30') })]);
  });

  it.each([
    ['null', null],
    ['a list', []],
    ['another version', { ...aDashboard(), version: 99 }],
    ['an unknown theme', { ...aDashboard(), theme: 'sepia' }],
    ['missing habits', { ...aDashboard(), habits: undefined }],
    ['an empty name', aDashboard({ habits: [aHabit({ name: ' ' })] })],
    [
      'an impossible day',
      { ...aDashboard(), habits: [{ ...aHabit(), completedDays: ['2027-02-30'] }] },
    ],
    [
      'a target of zero',
      aDashboard({ habits: [aHabit({ schedule: { kind: 'weekly', timesPerWeek: 0 } })] }),
    ],
    ['an event after midnight', aDashboard({ events: [anEvent({ start: 1440 })] })],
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
