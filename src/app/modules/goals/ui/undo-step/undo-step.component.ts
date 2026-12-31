import { Component, computed, inject, output, signal } from '@angular/core';
import { GoalsService } from '../../application/goals.service';
import { stepsOf } from '../../domain/goal';

/** Offers to undo a step that left the screen when it was ticked. It stays until it is used or closed. */
@Component({
  selector: 'app-undo-step',
  host: { role: 'status' },
  templateUrl: './undo-step.component.html',
  styleUrl: './undo-step.component.css',
})
export class UndoStep {
  private readonly service = inject(GoalsService);

  /** Emits the goal's id, so the page can give focus back to it. */
  readonly closed = output<string>();

  private readonly last = signal<{ goalId: string; stepId: string } | null>(null);
  protected readonly step = computed(() => {
    const last = this.last();
    const goal = this.service.goals().find(({ id }) => id === last?.goalId);
    return goal && stepsOf(goal).find((step) => step.id === last?.stepId && step.done);
  });

  offer(goalId: string, stepId: string): void {
    this.last.set({ goalId, stepId });
  }

  protected undo(): void {
    const last = this.last();
    if (last) void this.service.toggleStep(last.goalId, last.stepId);
    this.close();
  }

  protected close(): void {
    const last = this.last();
    this.last.set(null);
    if (last) this.closed.emit(last.goalId);
  }
}
