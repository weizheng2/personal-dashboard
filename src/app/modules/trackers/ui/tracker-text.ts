import { Target, Tracker, weeklyTarget } from '../domain/tracker';

/** "Every day", or "At least 25 min, 3 times a week". */
export function describeTracker({ target, schedule }: Tracker): string {
  const often = describeTimes(weeklyTarget(schedule));
  if (target.kind === 'check') return often;
  const limit = target.kind === 'atLeast' ? 'At least' : 'At most';
  return `${limit} ${target.amount} ${target.unit}, ${often.toLowerCase()}`;
}

export function describeTimes(times: number): string {
  if (times === 7) return 'Every day';
  return times === 1 ? 'Once a week' : `${times} times a week`;
}

/** "45 of 25 min", "2 of at most 3 hours" or "Not logged". */
export function describeAmount(target: Target, amount: number | null): string {
  if (amount === null) return 'Not logged';
  if (target.kind === 'check') return 'Done';
  return `${amount} of ${target.kind === 'atMost' ? 'at most ' : ''}${target.amount} ${target.unit}`;
}
