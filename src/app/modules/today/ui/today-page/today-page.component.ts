import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@modules/goals/application/goals.service';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { MAX_HABIT_WIDTH, MIN_HABIT_WIDTH } from '@modules/dashboard/domain/dashboard';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { nextStep } from '@modules/goals/domain/goal';
import { YearService } from '@modules/year/application/year.service';
import { YearGrid } from '@modules/year/ui/year-grid/year-grid.component';
import { LocalDate } from '@shared/domain/local-date';
import { countOf } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { trackDrag } from '@shared/ui/track-drag';
import { UndoStep } from '@modules/goals/ui/undo-step/undo-step.component';
import { DayCard } from '../day-card/day-card.component';
import { DayHeader } from '../day-header/day-header.component';
import { HabitCard } from '../habit-card/habit-card.component';
import { LastDays } from '../last-days/last-days.component';

/** In rem, and kept on the grid of 4 pixels. */
const HABIT_WIDTH = 25;
const WIDTH_STEP = 0.25;

@Component({
  selector: 'app-today-page',
  imports: [DayCard, DayHeader, HabitCard, LastDays, RouterLink, UndoStep, YearGrid],
  templateUrl: './today-page.component.html',
  styleUrl: './today-page.component.css',
})
export class TodayPage {
  private readonly trackers = inject(TrackersService).current;
  private readonly goalsService = inject(GoalsService);
  private readonly focus = injectFocus();
  private readonly undoStep = viewChild.required(UndoStep);
  private readonly appearance = inject(AppearanceService);

  protected readonly focused = computed(() => this.trackers().filter((t) => t.status === 'focus'));
  protected readonly others = computed(() => this.trackers().filter((t) => t.status !== 'focus'));

  /** Two small habits fit under each other beside the ones in focus. */
  protected readonly columns = computed(() => Math.ceil(this.others().length / 2));

  protected readonly minWidth = MIN_HABIT_WIDTH;
  protected readonly maxWidth = MAX_HABIT_WIDTH;
  /** While its edge is dragged. */
  private readonly draggedWidth = signal<number | null>(null);
  private readonly chosenWidth = computed(
    () => this.draggedWidth() ?? this.appearance.habitWidth(),
  );
  protected readonly isSized = computed(() => this.chosenWidth() !== null);
  protected readonly width = computed(() => this.chosenWidth() ?? HABIT_WIDTH);
  private dragListeners: AbortController | null = null;

  protected readonly year = inject(YearService).thisYear;
  protected readonly goodDays = computed(
    () => `${countOf(this.year().goodDays, 'good day')} this year`,
  );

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

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dragListeners?.abort());
  }

  /** All habits in focus change together, so the edge of the second one moves twice as far. */
  protected startResize(down: PointerEvent, habit: HTMLElement): void {
    if (down.button !== 0) return;
    down.preventDefault();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const { left, width } = habit.getBoundingClientRect();
    const start = habit.parentElement?.getBoundingClientRect().left ?? left;
    const column = Math.round((left - start) / width) + 1;
    this.dragListeners?.abort();
    this.dragListeners = trackDrag(down, {
      move: ({ clientX }) => {
        const next = (width + (clientX - down.clientX) / column) / rem;
        const onGrid = Math.round(next / WIDTH_STEP) * WIDTH_STEP;
        this.draggedWidth.set(Math.max(this.minWidth, Math.min(this.maxWidth, onGrid)));
      },
      drop: () => {
        void this.appearance.setHabitWidth(this.draggedWidth());
        this.draggedWidth.set(null);
      },
      cancel: () => this.draggedWidth.set(null),
    });
  }

  protected resizeWithKeys(event: KeyboardEvent): void {
    const width = {
      ArrowLeft: this.width() - 1,
      ArrowRight: this.width() + 1,
      Home: this.minWidth,
      End: this.maxWidth,
      Enter: null,
    }[event.key];
    if (width === undefined) return;
    event.preventDefault();
    void this.appearance.setHabitWidth(width);
  }

  protected resetWidth(): void {
    void this.appearance.setHabitWidth(null);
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
