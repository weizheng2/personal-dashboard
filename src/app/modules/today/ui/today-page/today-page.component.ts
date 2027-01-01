import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { TodoList } from '@modules/todos/ui/todo-list/todo-list.component';
import { YearService } from '@modules/year/application/year.service';
import { YearGrid } from '@modules/year/ui/year-grid/year-grid.component';
import { LocalDate } from '@shared/domain/local-date';
import { injectFocus } from '@shared/ui/inject-focus';
import { TodayService } from '../../application/today.service';
import { DayCard } from '../day-card/day-card.component';
import { DayHeader } from '../day-header/day-header.component';
import { GoalLine } from '../goal-line/goal-line.component';
import { HabitBoard } from '../habit-board/habit-board.component';
import { LastDays } from '../last-days/last-days.component';

@Component({
  selector: 'app-today-page',
  imports: [DayCard, DayHeader, HabitBoard, GoalLine, LastDays, RouterLink, TodoList, YearGrid],
  templateUrl: './today-page.component.html',
  styleUrl: './today-page.component.css',
})
export class TodayPage {
  private readonly trackers = inject(TrackersService);
  private readonly focus = injectFocus();

  protected readonly hasHabits = computed(() => this.trackers.current().length > 0);
  protected readonly hasPlaces = computed(() =>
    this.trackers.current().some(({ place }) => place !== null),
  );
  /** Whether the habits can be moved and resized. */
  protected readonly isEditing = signal(false);

  private readonly today = inject(TodayService).today;
  protected readonly year = inject(YearService).thisYear;
  protected readonly yearTitle = computed(() => `${this.today().slice(0, 4)} progress`);

  /** The earlier day being changed, or `null` for today. */
  protected readonly day = signal<LocalDate | null>(null);

  /** The button to reset goes away after it. */
  protected resetPlaces(): void {
    void this.trackers.resetPlaces();
    this.focus('.edit');
  }

  protected choose(day: LocalDate | null): void {
    this.day.set(day);
    this.focus('app-day-card input');
  }
}
