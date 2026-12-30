import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { GoalDraft, GoalsService } from '@application/goals.service';
import { goalProgress, nextStep } from '@domain/goal';
import { ConfirmButton } from '@ui/shared/confirm-button.component';
import { injectFocus } from '@ui/shared/inject-focus';
import { UndoStep } from '@ui/shared/undo-step.component';
import { GoalPictureView } from '@ui/shared/goal-picture.component';
import { GoalForm } from './goal-form.component';

@Component({
  selector: 'app-goals-page',
  imports: [ConfirmButton, GoalForm, GoalPictureView, UndoStep],
  templateUrl: './goals.page.html',
  styleUrl: './goals.page.css',
})
export class GoalsPage {
  private readonly service = inject(GoalsService);
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  /** The id of the goal being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);

  private readonly expanded = signal<ReadonlySet<string>>(new Set());

  protected readonly goals = computed(() =>
    this.service.goals().map((goal) => {
      const next = nextStep(goal);
      const isExpanded = this.expanded().has(goal.id);
      return {
        goal,
        progress: goalProgress(goal),
        isExpanded,
        steps: isExpanded ? goal.steps : next ? [next] : [],
        hasMore: goal.steps.length > (next ? 1 : 0),
      };
    }),
  );

  protected toggleStep(goalId: string, stepId: string): void {
    void this.service.toggleStep(goalId, stepId);
    if (this.expanded().has(goalId)) return;
    this.undoStep().offer(goalId, stepId);
    this.focusGoal(goalId);
  }

  protected toggleExpanded(goalId: string): void {
    this.expanded.update((expanded) => {
      const next = new Set(expanded);
      if (!next.delete(goalId)) next.add(goalId);
      return next;
    });
  }

  /** The undo bar takes focus when the goal has no steps left to show. */
  protected focusGoal(goalId: string): void {
    this.focus(`[data-goal=${JSON.stringify(goalId)}] input, .undo`);
  }

  protected add(draft: GoalDraft): void {
    void this.service.add(draft);
    this.close();
  }

  protected edit(id: string, draft: GoalDraft): void {
    void this.service.edit(id, draft);
    this.close();
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.editing.set(null);
    this.focus('.add');
  }

  /** Gives focus back to the button that opened the form. */
  protected close(): void {
    const id = this.editing();
    this.editing.set(null);
    this.focus(id === 'new' ? '.add' : `[data-edit=${JSON.stringify(id)}]`);
  }
}
