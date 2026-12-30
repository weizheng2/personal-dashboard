import { Component, computed, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@application/goals.service';
import { HabitsService } from '@application/habits.service';
import { TodayService } from '@application/today.service';
import { goalProgress, nextStep } from '@domain/goal';
import { isDoneOn, weekProgress } from '@domain/habit';
import { habitGrid } from '@domain/habit-grid';
import { streakOf } from '@domain/streak';
import { DayDot } from '@ui/shared/day-dot.component';
import { formatDayAndMonth, formatWeekday, streakText } from '@ui/shared/format';
import { GoalPictureView } from '@ui/shared/goal-picture.component';
import { injectFocus } from '@ui/shared/inject-focus';
import { UndoStep } from '@ui/shared/undo-step.component';

@Component({
  selector: 'app-today-page',
  imports: [DayDot, GoalPictureView, RouterLink, UndoStep],
  templateUrl: './today.page.html',
  styleUrl: './today.page.css',
})
export class TodayPage {
  private readonly habitsService = inject(HabitsService);
  private readonly goalsService = inject(GoalsService);
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  protected readonly weekday = computed(() => formatWeekday(this.today()));
  protected readonly date = computed(() => formatDayAndMonth(this.today()));

  protected readonly habits = computed(() =>
    this.habitsService.habits().map((habit) => ({
      id: habit.id,
      name: habit.name,
      color: habit.color,
      done: isDoneOn(habit, this.today()),
      week: habitGrid(habit, this.today(), 1).flatMap((week) => week.days),
      progress: weekProgress(habit, this.today()),
      streak: streakText(streakOf(habit, this.today())),
    })),
  );
  protected readonly doneToday = computed(() => this.habits().filter((habit) => habit.done).length);

  protected readonly hasGoals = computed(() => this.goalsService.goals().length > 0);
  protected readonly nextSteps = computed(() =>
    this.goalsService.goals().flatMap((goal) => {
      const step = nextStep(goal);
      return step ? [{ goal, step, progress: goalProgress(goal) }] : [];
    }),
  );

  protected toggleHabit(id: string): void {
    void this.habitsService.toggle(id, this.today());
  }

  protected completeStep(goalId: string, stepId: string): void {
    void this.goalsService.toggleStep(goalId, stepId);
    this.undoStep().offer(goalId, stepId);
    this.focusGoal(goalId);
  }

  /** The undo bar takes focus when the goal has no steps left to show. */
  protected focusGoal(goalId: string): void {
    this.focus(`[data-goal=${JSON.stringify(goalId)}] input, .undo`);
  }
}
