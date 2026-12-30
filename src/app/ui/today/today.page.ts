import { Component, computed, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@application/goals/goals.service';
import { HabitsService } from '@application/habits/habits.service';
import { TodayService } from '@application/today/today.service';
import { WeekService } from '@application/week/week.service';
import { goalProgress, nextStep } from '@domain/goals/goal';
import { isDoneOn, weekProgress } from '@domain/habits/habit';
import { habitGrid } from '@domain/habits/habit-grid';
import { streakOf } from '@domain/habits/streak';
import { summariseBalance } from '@domain/week/week-plan';
import { BalanceRadar } from '@ui/shared/balance-radar/balance-radar.component';
import { DayDot } from '@ui/shared/day-dot/day-dot.component';
import { streakText } from '@ui/shared/format';
import { GoalPictureView } from '@ui/shared/goal-picture/goal-picture.component';
import { injectFocus } from '@ui/shared/inject-focus';
import { QuickAdd } from '@ui/shared/quick-add/quick-add.component';
import { UndoStep } from '@ui/shared/undo-step/undo-step.component';
import { HeroCard } from './hero-card/hero-card.component';
import { PrioritiesCard } from './priorities-card/priorities-card.component';
import { RunSheetCard } from './run-sheet-card/run-sheet-card.component';
import { TrackerCards } from './tracker-cards/tracker-cards.component';

@Component({
  selector: 'app-today-page',
  imports: [
    BalanceRadar,
    DayDot,
    GoalPictureView,
    HeroCard,
    PrioritiesCard,
    QuickAdd,
    RouterLink,
    RunSheetCard,
    TrackerCards,
    UndoStep,
  ],
  templateUrl: './today.page.html',
  styleUrl: './today.page.css',
})
export class TodayPage {
  private readonly habitsService = inject(HabitsService);
  private readonly goalsService = inject(GoalsService);
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  protected readonly examples = [
    'Dentist Friday 5pm',
    'Swim every Tue and Fri 6:30am',
    'Order paint #Home !',
  ];
  protected readonly ratings = inject(WeekService).balance;
  protected readonly balance = computed(() => summariseBalance(this.ratings()));

  protected readonly habits = computed(() =>
    this.habitsService.habits().map((habit) => {
      const streak = streakOf(habit, this.today());
      return {
        id: habit.id,
        name: habit.name,
        done: isDoneOn(habit, this.today()),
        week: habitGrid(habit, this.today(), 1).flatMap((week) => week.days),
        progress: weekProgress(habit, this.today()),
        streak,
        streakText: streakText(streak),
      };
    }),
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
