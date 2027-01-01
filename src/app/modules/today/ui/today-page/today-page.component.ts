import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@modules/goals/application/goals.service';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { nextStep } from '@modules/goals/domain/goal';
import { YearService } from '@modules/year/application/year.service';
import { YearGrid } from '@modules/year/ui/year-grid/year-grid.component';
import { LocalDate } from '@shared/domain/local-date';
import { injectFocus } from '@shared/ui/inject-focus';
import { UndoStep } from '@modules/goals/ui/undo-step/undo-step.component';
import { TodayService } from '../../application/today.service';
import { DayCard } from '../day-card/day-card.component';
import { DayHeader } from '../day-header/day-header.component';
import { HabitBoard } from '../habit-board/habit-board.component';
import { LastDays } from '../last-days/last-days.component';

@Component({
  selector: 'app-today-page',
  imports: [DayCard, DayHeader, HabitBoard, LastDays, RouterLink, UndoStep, YearGrid],
  templateUrl: './today-page.component.html',
  styleUrl: './today-page.component.css',
})
export class TodayPage {
  private readonly trackers = inject(TrackersService);
  private readonly goalsService = inject(GoalsService);
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  protected readonly hasHabits = computed(() => this.trackers.current().length > 0);
  protected readonly hasSizes = computed(() =>
    this.trackers.current().some(({ columns }) => columns !== null),
  );
  /** Whether the habits can be moved and made wider. */
  protected readonly isEditing = signal(false);

  private readonly today = inject(TodayService).today;
  protected readonly year = inject(YearService).thisYear;
  protected readonly yearTitle = computed(() => `${this.today().slice(0, 4)} progress`);

  /** The earlier day being changed, or `null` for today. */
  protected readonly day = signal<LocalDate | null>(null);

  protected readonly hasGoals = computed(() => this.goalsService.goals().length > 0);
  protected readonly nextSteps = computed(() =>
    this.goalsService.goals().flatMap((goal) => {
      const step = nextStep(goal);
      if (!step) return [];
      const { done, total } = this.goalsService.progress().get(goal.id) ?? { done: 0, total: 0 };
      const isOnce = goal.measure.kind === 'once';
      return [{ goal, step, text: isOnce ? goal.note : `${goal.title}, ${done} of ${total}` }];
    }),
  );

  /** The button to reset goes away with the last width. */
  protected resetSizes(): void {
    void this.trackers.resetSizes();
    this.focus('.edit');
  }

  protected choose(day: LocalDate | null): void {
    this.day.set(day);
    this.focus('app-day-card input');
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
