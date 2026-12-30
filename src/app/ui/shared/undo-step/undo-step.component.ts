import { Component, computed, inject, output, signal } from '@angular/core';
import { GoalsService } from '@application/goals/goals.service';

/** Offers to undo a step that left the screen when it was ticked. It stays until it is used or closed. */
@Component({
  selector: 'app-undo-step',
  host: { role: 'status' },
  template: `
    @if (step(); as step) {
      <div class="bar">
        <span>Done: {{ step.title }}</span>
        <button type="button" class="button undo" (click)="undo()">Undo</button>
        <button type="button" class="button" (click)="close()">Close</button>
      </div>
    }
  `,
  styleUrl: './undo-step.component.css',
})
export class UndoStep {
  private readonly service = inject(GoalsService);

  /** Emits the goal's id, so the page can give focus back to it. */
  readonly closed = output<string>();

  private readonly last = signal<{ goalId: string; stepId: string } | null>(null);
  protected readonly step = computed(() => {
    const last = this.last();
    return this.service
      .goals()
      .find((goal) => goal.id === last?.goalId)
      ?.steps.find((step) => step.id === last?.stepId && step.done);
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
