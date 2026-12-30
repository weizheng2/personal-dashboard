import { LocalDate } from '@shared/domain/local-date';

export const GOAL_PICTURES = ['peak', 'track', 'home', 'workshop', 'garden', 'gym'] as const;
export type GoalPicture = (typeof GOAL_PICTURES)[number];

export interface GoalStep {
  readonly id: string;
  readonly title: string;
  readonly done: boolean;
}

export interface Goal {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  readonly picture: GoalPicture;
  readonly due: LocalDate | null;
  readonly steps: readonly GoalStep[];
}

export interface GoalProgress {
  readonly done: number;
  readonly total: number;
  /** From 0 to 1. A goal without steps has not started. */
  readonly ratio: number;
}

export function goalProgress(goal: Goal): GoalProgress {
  const total = goal.steps.length;
  const done = goal.steps.filter((step) => step.done).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

export function nextStep(goal: Goal): GoalStep | undefined {
  return goal.steps.find((step) => !step.done);
}

export function toggleStep(goal: Goal, stepId: string): Goal {
  return {
    ...goal,
    steps: goal.steps.map((step) => (step.id === stepId ? { ...step, done: !step.done } : step)),
  };
}
