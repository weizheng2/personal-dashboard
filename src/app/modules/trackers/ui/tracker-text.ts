import { Target, Tracker, weeklyTarget } from '../domain/tracker';

/** "Every day", or "At least 25 min, 3 times a week". */
export function describeTracker({ target, schedule }: Tracker): string {
  const often = describeTimes(weeklyTarget(schedule));
  if (target.kind === 'check') return often;
  const limit = target.kind === 'atLeast' ? 'At least' : 'At most';
  return `${limit} ${describeTotal(target.amount, target.unit)}, ${often.toLowerCase()}`;
}

export function describeTimes(times: number): string {
  if (times === 7) return 'Every day';
  return times === 1 ? 'Once a week' : `${times} times a week`;
}

/** "45 of 25 min", "1 h 10 min of 25 min", "2 of at most 3 hours" or "Not logged". */
export function describeAmount(target: Target, amount: number | null): string {
  if (amount === null) return 'Not logged';
  if (target.kind === 'check') return 'Done';
  const { unit, kind } = target;
  const isLong = unit === 'min' && Math.max(amount, target.amount) >= 60;
  const done = isLong ? describeTotal(amount, unit) : amount;
  return `${done} of ${kind === 'atMost' ? 'at most ' : ''}${describeTotal(target.amount, unit)}`;
}

/** "45 min" or "10 h 40 min". Other units stay as they are. */
export function describeTotal(amount: number, unit: string): string {
  const rounded = Math.round(amount);
  if (unit !== 'min' || rounded < 60) return `${Math.round(amount * 100) / 100} ${unit}`;
  const [hours, minutes] = [Math.floor(rounded / 60), rounded % 60];
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/** "45" or "1h05", for where there is little room. Other units stay as they are. */
export function shortAmount(amount: number, unit: string): string {
  const rounded = Math.round(amount);
  if (unit !== 'min' || rounded < 60) return String(amount);
  const minutes = rounded % 60;
  const hours = `${Math.floor(rounded / 60)}h`;
  return minutes === 0 ? hours : `${hours}${String(minutes).padStart(2, '0')}`;
}

/** Reads "70", "1h10", "1:10" or "1 h 10 min", and gives `null` for anything else. */
export function parseMinutes(text: string): number | null {
  const value = text.trim().toLowerCase().replace(',', '.');
  const minutes = /^(\d+(?:\.\d+)?)\s*(?:m|min)?$/.exec(value);
  if (minutes) return Number(minutes[1]);
  const hours = /^(\d+(?:\.\d+)?)\s*[h:]\s*(?:(\d+)\s*(?:m|min)?)?$/.exec(value);
  return hours ? Math.round(Number(hours[1]) * 60) + Number(hours[2] ?? 0) : null;
}
