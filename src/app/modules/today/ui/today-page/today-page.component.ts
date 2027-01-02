import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { HabitEditor } from '@modules/trackers/ui/habit-editor/habit-editor.component';
import { TodoList } from '@modules/todos/ui/todo-list/todo-list.component';
import { YearService } from '@modules/year/application/year.service';
import { YearGrid } from '@modules/year/ui/year-grid/year-grid.component';
import { injectFocus } from '@shared/ui/inject-focus';
import { injectMediaQuery, NARROW } from '@shared/ui/inject-media-query';
import { UnsavedChanges } from '@shared/ui/unsaved/unsaved-changes';
import { TodayService } from '../../application/today.service';
import { DayCard } from '../day-card/day-card.component';
import { DayHeader } from '../day-header/day-header.component';
import { GoalLine } from '../goal-line/goal-line.component';
import { HabitBoard } from '../habit-board/habit-board.component';

@Component({
  selector: 'app-today-page',
  imports: [DayCard, DayHeader, HabitBoard, HabitEditor, GoalLine, RouterLink, TodoList, YearGrid],
  templateUrl: './today-page.component.html',
  styleUrl: './today-page.component.css',
})
export class TodayPage {
  private readonly trackers = inject(TrackersService);
  private readonly focus = injectFocus();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly unsaved = inject(UnsavedChanges);

  private readonly isNarrow = injectMediaQuery(NARROW);
  /** The tasks are right above the habits then, and look like them. The same width as in the styles. */
  protected readonly isOneColumn = injectMediaQuery('(max-width: 71.99rem)');
  protected readonly hasHabits = computed(() => this.trackers.current().length > 0);
  protected readonly hasPlaces = computed(() =>
    this.trackers
      .current()
      .some(({ place, phonePlace }) => (this.isNarrow() ? phonePlace : place) !== null),
  );
  /** Whether the habits can be moved, resized and changed. */
  protected readonly isEditing = signal(false);

  /** The id of the habit in the form, or `new`. */
  protected readonly opened = signal<string | null>(null);
  protected readonly openedHabit = computed(() =>
    this.trackers.trackers().find(({ id }) => id === this.opened()),
  );
  protected readonly paused = computed(() =>
    this.trackers.trackers().filter(({ status }) => status === 'paused'),
  );

  protected readonly isChanging = computed(() => this.isEditing() || this.opened() !== null);
  /** From before the habits were being changed: the day is as tall as they are, but not as the form. */
  protected readonly dayHeight = signal(0);

  private readonly today = inject(TodayService).today;
  protected readonly year = inject(YearService).thisYear;
  protected readonly yearTitle = computed(() => `${this.today().slice(0, 4)} progress`);

  protected open(id: string): void {
    this.unsaved.leaveFor(() => {
      this.holdDay();
      this.opened.set(id);
    });
  }

  protected toggleEditing(): void {
    this.holdDay();
    this.isEditing.update((isEditing) => !isEditing);
  }

  private holdDay(): void {
    if (this.isChanging()) return;
    this.dayHeight.set(this.element.querySelector<HTMLElement>('app-day-card')?.offsetHeight ?? 0);
  }

  /** Gives focus back to what opened the form, or to the button to add one after deleting. */
  protected close(): void {
    const id = JSON.stringify(this.opened());
    this.opened.set(null);
    if (!this.hasHabits()) this.isEditing.set(false);
    this.focus(`[data-habit=${id}] .pencil`, `[data-paused=${id}]`, '.add');
  }

  /** The button to reset goes away after it. */
  protected resetPlaces(): void {
    void (this.isNarrow() ? this.trackers.resetPhonePlaces() : this.trackers.resetPlaces());
    this.focus('.edit');
  }
}
