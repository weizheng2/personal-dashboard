import {
  Goal,
  goalProgress,
  GoalProgress,
  habitAmounts,
  linkedTrackers,
  sharedUnit,
} from '@modules/goals/domain/goal';
import { Tracker } from '@modules/trackers/domain/tracker';
import { addDays, daysBetween, LocalDate } from '@shared/domain/local-date';
import { sum } from './statistics';
import { Span } from './stats-period';

/** A finish further away than this is no forecast. */
const MAX_FORECAST = 3650;

export type PaceStatus = 'done' | 'onTrack' | 'behind' | 'late' | 'open';

export interface GoalPace {
  readonly goal: Goal;
  readonly progress: GoalProgress;
  /** Of what a habit adds up to. `null` counts days, and steps for other goals. */
  readonly unit: string | null;
  readonly daysLeft: number | null;
  /** How much was added a week in the period. Only habits say when. */
  readonly perWeek: number | null;
  /** How much a week it takes to finish in time. */
  readonly needed: number | null;
  /** When it is done at the current pace. */
  readonly finish: LocalDate | null;
  readonly status: PaceStatus;
  /** What it added up to on each day, for habits. */
  readonly totals: readonly { readonly date: LocalDate; readonly total: number }[];
}

/** Takes the pace from the period, and goes on from today with it. */
export function goalPace(
  goal: Goal,
  trackers: readonly Tracker[],
  period: Span,
  today: LocalDate,
): GoalPace {
  const progress = goalProgress(goal, trackers);
  const left = Math.max(0, progress.total - progress.done);
  const daysLeft = goal.due === null ? null : daysBetween(today, goal.due);
  const { measure } = goal;
  const isHabits = measure.kind === 'habits';
  const linked = isHabits ? linkedTrackers(measure.trackerIds, trackers) : [];
  const amounts = isHabits ? habitAmounts(linked, measure.from) : [];

  let perDay: number | null = null;
  if (isHabits && measure.from <= period.last) {
    const since = measure.from > period.first ? measure.from : period.first;
    const added = amounts.filter(({ date }) => date >= since && date <= period.last);
    perDay = sum(added.map(({ amount }) => amount)) / (daysBetween(since, period.last) + 1);
  }
  const wait = perDay ? Math.ceil(left / perDay) : Infinity;
  const finish = left > 0 && wait <= MAX_FORECAST ? addDays(today, wait) : null;
  return {
    goal,
    progress,
    unit: isHabits ? sharedUnit(linked) : null,
    daysLeft,
    perWeek: perDay === null ? null : perDay * 7,
    needed: daysLeft !== null && daysLeft > 0 && left > 0 ? (left / daysLeft) * 7 : null,
    finish,
    status: statusOf(goal, progress, perDay, finish, daysLeft),
    totals: isHabits ? totalsOf(amounts, measure.from, today) : [],
  };
}

function statusOf(
  { due }: Goal,
  { ratio }: GoalProgress,
  perDay: number | null,
  finish: LocalDate | null,
  daysLeft: number | null,
): PaceStatus {
  if (ratio >= 1) return 'done';
  if (due === null || daysLeft === null) return 'open';
  if (daysLeft < 0) return 'late';
  if (perDay === null) return 'open';
  return finish !== null && finish <= due ? 'onTrack' : 'behind';
}

function totalsOf(
  amounts: readonly { readonly date: LocalDate; readonly amount: number }[],
  from: LocalDate,
  today: LocalDate,
): { date: LocalDate; total: number }[] {
  const byDay = new Map<LocalDate, number>();
  for (const { date, amount } of amounts) byDay.set(date, (byDay.get(date) ?? 0) + amount);
  let total = 0;
  return Array.from({ length: Math.max(0, daysBetween(from, today) + 1) }, (_, index) => {
    const date = addDays(from, index);
    total += byDay.get(date) ?? 0;
    return { date, total };
  });
}
