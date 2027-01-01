import { keptDays, Tracker } from '@modules/trackers/domain/tracker';
import { LocalDate } from '@shared/domain/local-date';

export const MEASURES = ['steps', 'habits', 'once'] as const;
/** How often why is asked. By then it is mostly a principle. */
export const MAX_WHYS = 5;
export type MeasureKind = (typeof MEASURES)[number];

export interface GoalStep {
  readonly id: string;
  readonly title: string;
  readonly done: boolean;
}

/** What tells how far a goal is: its steps, what its habits add up to, or doing it once (ADR-012). */
export type Measure =
  | { readonly kind: 'steps'; readonly steps: readonly GoalStep[] }
  | {
      readonly kind: 'habits';
      readonly trackerIds: readonly string[];
      readonly amount: number;
      /** The first day that counts. */
      readonly from: LocalDate;
    }
  | { readonly kind: 'once'; readonly done: boolean };

export interface Goal {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  /** Each one is why the one before it matters, and the first one why the goal does. */
  readonly whys: readonly string[];
  readonly due: LocalDate | null;
  readonly measure: Measure;
}

export interface GoalProgress {
  readonly done: number;
  readonly total: number;
  /** From 0 to 1. A goal without steps has not started. */
  readonly ratio: number;
}

export function goalProgress(goal: Goal, trackers: readonly Tracker[]): GoalProgress {
  const { measure } = goal;
  if (measure.kind === 'habits') {
    const done = habitTotal(linkedTrackers(measure.trackerIds, trackers), measure.from);
    const ratio = measure.amount === 0 ? 0 : Math.min(1, done / measure.amount);
    return { done, total: measure.amount, ratio };
  }
  const steps = stepsOf(goal);
  const done = steps.filter((step) => step.done).length;
  return { done, total: steps.length, ratio: steps.length === 0 ? 0 : done / steps.length };
}

/** A goal to do once is its own only step. */
export function stepsOf({ id, title, measure }: Goal): readonly GoalStep[] {
  if (measure.kind === 'habits') return [];
  return measure.kind === 'steps' ? measure.steps : [{ id, title, done: measure.done }];
}

export function nextStep(goal: Goal): GoalStep | undefined {
  return stepsOf(goal).find((step) => !step.done);
}

export function toggleStep(goal: Goal, stepId: string): Goal {
  const { measure } = goal;
  if (measure.kind === 'habits') return goal;
  if (measure.kind === 'once') return { ...goal, measure: { kind: 'once', done: !measure.done } };
  const steps = measure.steps.map((step) =>
    step.id === stepId ? { ...step, done: !step.done } : step,
  );
  return { ...goal, measure: { kind: 'steps', steps } };
}

/** A habit that was deleted is left out. */
export function linkedTrackers(ids: readonly string[], trackers: readonly Tracker[]): Tracker[] {
  return trackers.filter((tracker) => ids.includes(tracker.id));
}

/**
 * The unit that amounts can be added up in. It is `null` when there isn't one for all of them, and
 * then the days they were kept are counted.
 */
export function sharedUnit(trackers: readonly Tracker[]): string | null {
  const units = trackers.map(({ target }) => (target.kind === 'atLeast' ? target.unit : null));
  const [first] = units;
  return first !== undefined && units.every((unit) => unit === first) ? first : null;
}

/** What each day adds to a goal, in the shared unit or as one for each time a habit was kept. */
export function habitAmounts(
  trackers: readonly Tracker[],
  from: LocalDate,
): { date: LocalDate; amount: number }[] {
  const isCounted = sharedUnit(trackers) === null;
  return trackers
    .flatMap((tracker) =>
      isCounted
        ? keptDays(tracker).map((date) => ({ date, amount: 1 }))
        : tracker.entries.map(({ date, amount }) => ({ date, amount })),
    )
    .filter(({ date }) => date >= from);
}

function habitTotal(trackers: readonly Tracker[], from: LocalDate): number {
  const total = habitAmounts(trackers, from).reduce((sum, { amount }) => sum + amount, 0);
  return Math.round(total * 100) / 100;
}
