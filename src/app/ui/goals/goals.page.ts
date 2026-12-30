import { Component, computed, inject, signal } from '@angular/core';
import { GoalDraft, GoalsService } from '@application/goals.service';
import { goalProgress } from '@domain/goal';
import { ConfirmButton } from '@ui/shared/confirm-button.component';
import { injectFocus } from '@ui/shared/inject-focus';
import { GoalPictureView } from '@ui/shared/goal-picture.component';
import { GoalForm } from './goal-form.component';

@Component({
  selector: 'app-goals-page',
  imports: [ConfirmButton, GoalForm, GoalPictureView],
  templateUrl: './goals.page.html',
  styleUrl: './goals.page.css',
})
export class GoalsPage {
  private readonly service = inject(GoalsService);
  private readonly focus = injectFocus();

  /** The id of the goal being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);

  protected readonly goals = computed(() =>
    this.service.goals().map((goal) => ({ goal, progress: goalProgress(goal) })),
  );

  protected toggleStep(goalId: string, stepId: string): void {
    void this.service.toggleStep(goalId, stepId);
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
