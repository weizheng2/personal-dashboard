import { describeTotal } from '@modules/trackers/ui/tracker-text';
import {
  formatMonth,
  formatPercent,
  formatPeriod,
  formatShortDate,
  roundTo,
} from '@shared/ui/format';
import { shiftPeriod } from '@shared/domain/period';
import { Metric } from '../domain/metric';
import { Span, StatsPeriod } from '../domain/stats-period';

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const LONG_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

/** "December", "Oct to Dec" or "2026". */
export function titleOf({ kind, first }: StatsPeriod): string {
  if (kind !== 'quarter') return formatPeriod(kind, first);
  return `${formatMonth(first)} to ${formatMonth(shiftPeriod('month', first, 2))}`;
}

/** "2 Oct to 31 Dec 2026", or "2026" for a whole year. */
export function describeSpan({ first, last }: Span): string {
  if (first.endsWith('-01-01') && last.endsWith('-12-31')) return first.slice(0, 4);
  return `${formatShortDate(first)} to ${formatShortDate(last)} ${last.slice(0, 4)}`;
}

/** "7.2", "1 h 5 min", or "82%" for how often there was a tick. */
export function describeValue({ kind, unit }: Pick<Metric, 'kind' | 'unit'>, value: number | null) {
  if (value === null) return '–';
  if (kind === 'score') return value.toFixed(1);
  if (kind === 'tick') return formatPercent(value);
  return describeTotal(roundTo(value, Math.abs(value) < 20 ? 1 : 0), unit);
}

/** "Up from 66%", when there is something to compare it with. */
export function describeChange(
  value: number | null,
  previous: number | null,
  describe: (value: number) => string,
): string {
  if (value === null || previous === null) return 'Nothing to compare with';
  const [now, before] = [describe(value), describe(previous)];
  if (now === before) return 'Same as before';
  return `${value > previous ? 'Up' : 'Down'} from ${before}`;
}

/** "+6%" or "−0.4". */
export function signed(value: number, decimals = 0, unit = ''): string {
  const rounded = roundTo(Math.abs(value), decimals);
  const sign = rounded === 0 ? '' : value > 0 ? '+' : '−';
  return `${sign}${rounded.toFixed(decimals)}${unit}`;
}

export function describeStrength(r: number): string {
  const strength = Math.abs(r);
  if (strength < 0.3) return 'Weak';
  return strength < 0.5 ? 'Medium' : 'Strong';
}

/** Says how two move together, without saying that one causes the other. */
export function describeConnection(x: string, y: string, r: number, lag: number): string {
  const tends = r > 0 ? 'higher' : 'lower';
  return lag === 0
    ? `When ${x} is higher, ${y} tends to be ${tends}`
    : `When ${x} is higher, ${y} tends to be ${tends} the next day`;
}
