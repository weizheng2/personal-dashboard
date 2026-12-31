import { Component, computed, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@modules/goals/application/goals.service';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { TodayService } from '../../application/today.service';
import { WeekService } from '@modules/week/application/week.service';
import { goalProgress, nextStep } from '@modules/goals/domain/goal';
import { isKeptOn, weekProgress } from '@modules/trackers/domain/tracker';
import { trackerGrid } from '@modules/trackers/domain/tracker-grid';
import { streakOf } from '@modules/trackers/domain/streak';
import { summariseBalance } from '@modules/week/domain/week-plan';
import { BalanceRadar } from '@modules/week/ui/balance-radar/balance-radar.component';
import { DayBox } from '@shared/ui/day-box/day-box.component';
import { GoalPictureView } from '@modules/goals/ui/goal-picture/goal-picture.component';
import { injectFocus } from '@shared/ui/inject-focus';
import { TrackerLog } from '@modules/trackers/ui/tracker-log/tracker-log.component';
import { UndoStep } from '@modules/goals/ui/undo-step/undo-step.component';
import { HeroCard } from '../hero-card/hero-card.component';
import { PrioritiesCard } from '../priorities-card/priorities-card.component';
import { RunSheetCard } from '../run-sheet-card/run-sheet-card.component';

@Component({
  selector: 'app-today-page',
  imports: [
    BalanceRadar,
    DayBox,
    GoalPictureView,
    HeroCard,
    PrioritiesCard,
    RouterLink,
    RunSheetCard,
    TrackerLog,
    UndoStep,
  ],
  templateUrl: './today-page.component.html',
  styleUrl: './today-page.component.css',
})
export class TodayPage {
  private readonly trackersService = inject(TrackersService);
  private readonly goalsService = inject(GoalsService);
  protected readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  protected readonly ratings = inject(WeekService).balance;
  protected readonly balance = computed(() => summariseBalance(this.ratings()));

  protected readonly trackers = computed(() =>
    this.trackersService.current().map((tracker) => {
      const streak = streakOf(tracker, this.today());
      return {
        tracker,
        isKept: isKeptOn(tracker, this.today()),
        week: trackerGrid(tracker, this.today(), 1).flatMap((week) => week.days),
        progress: weekProgress(tracker, this.today()),
        streak,
        streakText: streak.current === 0 ? '' : `${streak.current}-${streak.unit} streak`,
      };
    }),
  );
  protected readonly keptToday = computed(() => this.trackers().filter((t) => t.isKept).length);

  protected readonly hasGoals = computed(() => this.goalsService.goals().length > 0);
  protected readonly nextSteps = computed(() =>
    this.goalsService.goals().flatMap((goal) => {
      const step = nextStep(goal);
      return step ? [{ goal, step, progress: goalProgress(goal) }] : [];
    }),
  );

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
