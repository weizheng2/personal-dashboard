import { DayLog } from '../../domain/day-log';
import { amountOn, isKeptOn, Tracker } from '@modules/trackers/domain/tracker';
import { streakOf } from '@modules/trackers/domain/streak';
import { describeAmount } from '@modules/trackers/ui/tracker-text';
import { formatDayAndMonth, formatWeekday } from '@shared/ui/format';

/** The day as text to paste somewhere else. Only the habits in focus are named. */
export function recapText(
  log: DayLog,
  trackers: readonly Tracker[],
  progress: { readonly done: number; readonly total: number },
): string {
  const focus = trackers.filter((tracker) => tracker.status === 'focus');
  const numbers = [
    `${formatWeekday(log.date)} ${formatDayAndMonth(log.date)}`,
    ...(progress.total > 0 ? [`${progress.done} of ${progress.total} habits done`] : []),
    ...focus.map((tracker) => describeDay(tracker, log)),
    ...(log.score === null ? [] : [`The day: ${log.score}/10`]),
  ].join('\n');
  return [numbers, log.recap.trim()].filter(Boolean).join('\n\n');
}

function describeDay(tracker: Tracker, { date }: DayLog): string {
  const amount = amountOn(tracker, date);
  const isTick = tracker.target.kind === 'check';
  const result = isTick
    ? isKeptOn(tracker, date)
      ? 'done'
      : 'not done'
    : amount === null
      ? 'not logged'
      : describeAmount(tracker.target, amount);
  const { current, unit } = streakOf(tracker, date);
  return `${tracker.name}: ${result}${current > 1 ? `, ${current}-${unit} streak` : ''}`;
}
