import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { GoalDraft, GoalsService } from '../../application/goals.service';
import { TodayService } from '@modules/today/application/today.service';
import { goalProgress, nextStep } from '../../domain/goal';
import { daysBetween, LocalDate } from '@shared/domain/local-date';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { countOf, formatNearDay } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { UndoStep } from '../undo-step/undo-step.component';
import { GoalPictureView } from '../goal-picture/goal-picture.component';
import { GoalForm } from '../goal-form/goal-form.component';

@Component({
  selector: 'app-goals-page',
  imports: [ConfirmButton, GoalForm, GoalPictureView, UndoStep],
  templateUrl: './goals-page.component.html',
  styleUrl: './goals-page.component.css',
})
export class GoalsPage {
  private readonly service = inject(GoalsService);
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  /** The id of the goal being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);

  private readonly expanded = signal<ReadonlySet<string>>(new Set());

  protected readonly goals = computed(() =>
    this.service.goals().map((goal) => {
      const next = nextStep(goal);
      const isExpanded = this.expanded().has(goal.id);
      const progress = goalProgress(goal);
      return {
        goal,
        progress,
        percent: Math.round(progress.ratio * 100),
        due: goal.due && progress.ratio < 1 ? this.describeDue(goal.due) : '',
        isExpanded,
        steps: isExpanded ? goal.steps : next ? [next] : [],
        hasMore: goal.steps.length > (next ? 1 : 0),
      };
    }),
  );

  private describeDue(due: LocalDate): string {
    const left = daysBetween(this.today(), due);
    const date = formatNearDay(due, this.today());
    if (left === 0) return 'Due today';
    return left > 0 ? `${countOf(left, 'day')} left, ${date}` : `Was due ${date}`;
  }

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
