import { aDashboard, aGoal, aHabit, days } from '@testing/builders';
import { InvalidDashboardError, parseDashboard } from './dashboard.parser';

describe('parseDashboard', () => {
  it('should return an equal dashboard after a JSON round trip', () => {
    const dashboard = aDashboard({ habits: [aHabit({ completedDays: days('2026-12-30') })] });
    expect(parseDashboard(JSON.parse(JSON.stringify(dashboard)))).toEqual(dashboard);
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
    ['another version', { ...aDashboard(), version: 2 }],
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
    ['repeated ids', aDashboard({ goals: [aGoal(), aGoal()] })],
  ])('should reject %s', (_, value) => {
    expect(() => parseDashboard(value)).toThrow(InvalidDashboardError);
  });
});
