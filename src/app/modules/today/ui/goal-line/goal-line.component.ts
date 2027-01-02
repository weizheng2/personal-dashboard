import { Component, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@modules/goals/application/goals.service';
import { UndoStep } from '@modules/goals/ui/undo-step/undo-step.component';
import { daysBetween } from '@shared/domain/local-date';
import { countOf } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { TodayService } from '../../application/today.service';

/** The one goal to focus on, how far it is and what is behind it. */
@Component({
  selector: 'app-goal-line',
  imports: [RouterLink, UndoStep],
  templateUrl: './goal-line.component.html',
  styleUrl: './goal-line.component.css',
})
export class GoalLine {
  protected readonly service = inject(GoalsService);
  private readonly today = inject(TodayService).today;
  protected readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  protected readonly hasGoals = computed(() => this.service.goals().length > 0);
  protected readonly choices = this.service.unfinished;
  protected readonly goal = computed(() => {
    const goal = this.service.inFocus();
    if (!goal) return null;
    const ratio = this.service.progress().get(goal.id)?.ratio ?? 0;
    const left = goal.due ? daysBetween(this.today(), goal.due) : -1;
    return {
      id: goal.id,
      title: goal.title,
      whys: goal.whys,
      /** `null` for a goal to do once. */
      percent: goal.measure.kind === 'once' ? null : Math.floor(ratio * 100),
      due: left < 0 ? '' : left === 0 ? 'Due today' : `${countOf(left, 'day')} left`,
    };
  });

  private readonly focusedId = computed(() => this.goal()?.id);
  private readonly lastWhy = computed(() => (this.goal()?.whys.length ?? 0) - 1);
  /** The last one, which goes deepest, until another is chosen. */
  protected readonly shownWhy = linkedSignal<{ id?: string; last: number }, number>({
    source: () => ({ id: this.focusedId(), last: this.lastWhy() }),
    computation: ({ last }) => last,
  });

  /** Of a goal to do once. The next goal takes its place, so there is a way back. */
  protected finish(id: string): void {
    void this.service.toggleStep(id, id);
    this.undoStep().offer(id, id);
    this.focus('.undo');
  }
}
