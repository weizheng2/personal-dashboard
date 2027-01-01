import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { GoalDraft, GoalsService } from '../../application/goals.service';
import { TodayService } from '@modules/today/application/today.service';
import {
  Goal,
  GoalProgress,
  linkedTrackers,
  MAX_WHYS,
  nextStep,
  sharedUnit,
  stepsOf,
} from '../../domain/goal';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { daysBetween, LocalDate } from '@shared/domain/local-date';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { countOf, formatNearDay, roundTo } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { UndoStep } from '../undo-step/undo-step.component';
import { GoalForm } from '../goal-form/goal-form.component';

@Component({
  selector: 'app-goals-page',
  imports: [ConfirmButton, GoalForm, UndoStep],
  templateUrl: './goals-page.component.html',
  styleUrl: './goals-page.component.css',
})
export class GoalsPage {
  private readonly service = inject(GoalsService);
  private readonly today = inject(TodayService).today;
  private readonly trackers = inject(TrackersService).trackers;
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  /** The id of the goal being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);

  private readonly expanded = signal<ReadonlySet<string>>(new Set());

  protected readonly goals = computed(() =>
    this.service.goals().map((goal) => {
      const next = nextStep(goal);
      const steps = stepsOf(goal);
      const isExpanded = this.expanded().has(goal.id);
      const progress = this.service.progress().get(goal.id) ?? { done: 0, total: 0, ratio: 0 };
      const isOnce = goal.measure.kind === 'once';
      return {
        goal,
        percent: Math.floor(progress.ratio * 100),
        isOnce,
        whys: progress.ratio === 1 ? [] : goal.whys.map(labelWhy),
        isFinished: progress.ratio === 1,
        due: goal.due && progress.ratio < 1 ? this.describeDue(goal.due) : '',
        ...this.describe(goal, progress),
        isExpanded,
        steps: isExpanded || isOnce ? steps : next ? [next] : [],
        hasMore: !isOnce && steps.length > (next ? 1 : 0),
        moreLabel: !isExpanded
          ? `Show all ${steps.length} steps`
          : next
            ? 'Show only the next step'
            : 'Hide the steps',
      };
    }),
  );

  /** How far it is, and what a goal made of habits still needs. */
  private describe(goal: Goal, progress: GoalProgress): { text: string; hint: string } {
    const { done, total, ratio } = progress;
    const { measure, due } = goal;
    if (measure.kind === 'once') return { text: '', hint: '' };
    if (measure.kind === 'steps') {
      if (total === 0) return { text: 'No steps yet', hint: '' };
      const text = ratio === 1 ? `All ${total} steps` : `${done} of ${total} steps done`;
      return { text, hint: '' };
    }
    const linked = linkedTrackers(measure.trackerIds, this.trackers());
    if (linked.length === 0) return { text: 'Its habits were deleted', hint: '' };
    const unit = sharedUnit(linked);
    const describe = (amount: number) =>
      unit === null ? countOf(amount, 'time') : describeTotal(amount, unit);
    const names = linked.map(({ name }) => name).join(', ');
    const left = due ? daysBetween(this.today(), due) : 0;
    const pace =
      ratio < 1 && left > 7 ? `, ${describe(roundTo(((total - done) / left) * 7, 1))} a week` : '';
    return {
      text: `${describe(done)} of ${describe(total)}`,
      hint:
        `${names}, since ${formatNearDay(measure.from, this.today())}` +
        (ratio < 1 ? `. ${describe(roundTo(total - done, 2))} to go${pace}` : ''),
    };
  }

  private describeDue(due: LocalDate): string {
    const left = daysBetween(this.today(), due);
    const date = formatNearDay(due, this.today());
    if (left === 0) return 'Due today';
    return left > 0 ? `${countOf(left, 'day')} left, ${date}` : `Was due ${date}`;
  }

  protected toggleStep(goalId: string, stepId: string): void {
    void this.service.toggleStep(goalId, stepId);
    const goal = this.service.goals().find(({ id }) => id === goalId);
    // The box stays on screen, so there is nothing to offer.
    if (goal?.measure.kind === 'once' || this.expanded().has(goalId)) return;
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

function labelWhy(text: string, index: number): { label: string; text: string } {
  return { label: index === MAX_WHYS - 1 ? 'Principle' : 'Why?', text };
}
