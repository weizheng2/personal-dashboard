import { computed, inject, Injectable } from '@angular/core';
import { Goal, goalProgress, GoalStep, Measure, toggleStep } from '../domain/goal';
import { LocalDate } from '@shared/domain/local-date';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';

export interface GoalDraft {
  readonly title: string;
  readonly note: string;
  readonly whys: readonly string[];
  readonly due: LocalDate | null;
  /** Steps without an id are new. */
  readonly measure:
    | Exclude<Measure, { kind: 'steps' }>
    | {
        readonly kind: 'steps';
        readonly steps: readonly (Omit<GoalStep, 'id'> & { readonly id?: string })[];
      };
}

@Injectable({ providedIn: 'root' })
export class GoalsService {
  private readonly store = inject(DashboardStore);

  readonly goals = computed(() => this.store.dashboard().goals);
  readonly progress = computed(() => {
    const { goals, trackers } = this.store.dashboard();
    return new Map(goals.map((goal) => [goal.id, goalProgress(goal, trackers)]));
  });

  readonly unfinished = computed(() =>
    this.goals().filter(({ id }) => this.progress().get(id)?.ratio !== 1),
  );
  /** The chosen goal, or the first one that is left when that one is finished or deleted. */
  readonly inFocus = computed(() => {
    const chosen = this.store.dashboard().goalInFocus;
    const unfinished = this.unfinished();
    return unfinished.find(({ id }) => id === chosen) ?? unfinished[0] ?? null;
  });

  async putInFocus(id: string): Promise<void> {
    await this.store.update((dashboard) => ({ ...dashboard, goalInFocus: id }));
  }

  async toggleStep(goalId: string, stepId: string): Promise<void> {
    await this.change((goals) =>
      goals.map((goal) => (goal.id === goalId ? toggleStep(goal, stepId) : goal)),
    );
  }

  async add(draft: GoalDraft): Promise<void> {
    if (!draft.title.trim()) return;
    await this.change((goals) => [...goals, { id: newId(), ...fromDraft(draft) }]);
  }

  async edit(id: string, draft: GoalDraft): Promise<void> {
    if (!draft.title.trim()) return;
    await this.change((goals) =>
      goals.map((goal) => (goal.id === id ? { id, ...fromDraft(draft) } : goal)),
    );
  }

  async remove(id: string): Promise<void> {
    await this.change((goals) => goals.filter((goal) => goal.id !== id));
  }

  private change(change: (goals: readonly Goal[]) => readonly Goal[]): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, goals: change(dashboard.goals) }));
  }
}

function fromDraft(draft: GoalDraft): Omit<Goal, 'id'> {
  return {
    title: draft.title.trim(),
    note: draft.note.trim(),
    whys: draft.whys.map((why) => why.trim()).filter((why) => why),
    due: draft.due,
    measure: measureOf(draft.measure),
  };
}

function measureOf(measure: GoalDraft['measure']): Measure {
  if (measure.kind !== 'steps') return measure;
  return {
    kind: 'steps',
    steps: measure.steps
      .filter((step) => step.title.trim())
      .map((step) => ({ id: step.id ?? newId(), title: step.title.trim(), done: step.done })),
  };
}
