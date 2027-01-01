import { describeAmount, parseMinutes, shortAmount } from '@modules/trackers/ui/tracker-text';

describe('minutes', () => {
  it.each([
    ['70', 70],
    ['45 min', 45],
    ['1h10', 70],
    ['1:05', 65],
    ['1 h 10 min', 70],
    ['1,5h', 90],
    ['2h', 120],
    ['soon', null],
    ['-5', null],
  ])('should read %s', (text, minutes) => {
    expect(parseMinutes(text)).toBe(minutes);
  });

  it.each([5, 59, 60, 65, 130])('should read back what it writes for %s', (minutes) => {
    expect(parseMinutes(shortAmount(minutes, 'min'))).toBe(minutes);
  });

  it('should only use hours from one hour on', () => {
    const target = { kind: 'atLeast', amount: 30, unit: 'min', steps: [5] } as const;
    expect(describeAmount(target, 45)).toBe('45 / 30 min');
    expect(describeAmount(target, 70)).toBe('1 h 10 min / 30 min');
    expect(describeAmount({ ...target, amount: 7, unit: 'hours' }, 7.5)).toBe('7.5 / 7 h');
    expect(shortAmount(70, 'pages')).toBe('70');
  });
});
