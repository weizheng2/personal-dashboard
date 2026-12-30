import { computed, inject, Injectable } from '@angular/core';
import { Goal, GoalPicture, GoalStep, toggleStep } from '../domain/goal';
import { LocalDate } from '@shared/domain/local-date';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';

export interface GoalDraft {
  readonly title: string;
  readonly note: string;
  readonly picture: GoalPicture;
  readonly due: LocalDate | null;
  /** Steps without an id are new. */
  readonly steps: readonly (Omit<GoalStep, 'id'> & { readonly id?: string })[];
}

@Injectable({ providedIn: 'root' })
export class GoalsService {
  private readonly store = inject(DashboardStore);

  readonly goals = computed(() => this.store.dashboard().goals);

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
    picture: draft.picture,
    due: draft.due,
    steps: draft.steps
      .filter((step) => step.title.trim())
      .map((step) => ({ id: step.id ?? newId(), title: step.title.trim(), done: step.done })),
  };
}
