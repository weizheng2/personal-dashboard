import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@modules/goals/application/goals.service';
import { DayLogService } from '../../application/day-log.service';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { goalProgress, nextStep } from '@modules/goals/domain/goal';
import { YearService } from '@modules/year/application/year.service';
import { YearGrid } from '@modules/year/ui/year-grid/year-grid.component';
import { LocalDate } from '@shared/domain/local-date';
import { countOf } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { UndoStep } from '@modules/goals/ui/undo-step/undo-step.component';
import { CalendarCard } from '../calendar-card/calendar-card.component';
import { DayCard } from '../day-card/day-card.component';
import { DayHeader } from '../day-header/day-header.component';
import { DayList } from '../day-list/day-list.component';
import { HabitCard } from '../habit-card/habit-card.component';

const EARLIER_DAYS = 5;

@Component({
  selector: 'app-today-page',
  imports: [CalendarCard, DayCard, DayHeader, DayList, HabitCard, RouterLink, UndoStep, YearGrid],
  templateUrl: './today-page.component.html',
  styleUrl: './today-page.component.css',
})
export class TodayPage {
  private readonly trackers = inject(TrackersService).current;
  private readonly goalsService = inject(GoalsService);
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);

  protected readonly focused = computed(() => this.trackers().filter((t) => t.status === 'focus'));
  protected readonly others = computed(() => this.trackers().filter((t) => t.status !== 'focus'));

  protected readonly year = inject(YearService).thisYear;
  protected readonly goodDays = computed(
    () => `${countOf(this.year().goodDays, 'good day')} this year`,
  );

  private readonly logs = inject(DayLogService);
  protected readonly lastDays = computed(() => this.logs.earlier(EARLIER_DAYS));
  /** The earlier day being changed, or `null` for today. */
  protected readonly day = signal<LocalDate | null>(null);

  protected readonly hasGoals = computed(() => this.goalsService.goals().length > 0);
  protected readonly nextSteps = computed(() =>
    this.goalsService.goals().flatMap((goal) => {
      const step = nextStep(goal);
      return step ? [{ goal, step, progress: goalProgress(goal) }] : [];
    }),
  );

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
