import { Component, computed, inject, signal } from '@angular/core';
import { HabitDraft, HabitsService } from '../../application/habits.service';
import { TodayService } from '@modules/today/application/today.service';
import { isDoneOn, weeklyTarget } from '../../domain/habit';
import { LocalDate } from '@shared/domain/local-date';
import { streakOf } from '../../domain/streak';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { injectFocus } from '@shared/ui/inject-focus';
import { countOf } from '@shared/ui/format';
import { HabitForm } from '../habit-form/habit-form.component';
import { HabitGrid } from '../habit-grid/habit-grid.component';

@Component({
  selector: 'app-habits-page',
  imports: [ConfirmButton, HabitForm, HabitGrid],
  templateUrl: './habits-page.component.html',
  styleUrl: './habits-page.component.css',
})
export class HabitsPage {
  private readonly service = inject(HabitsService);
  private readonly focus = injectFocus();
  protected readonly today = inject(TodayService).today;

  /** The id of the habit being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);

  protected readonly habits = computed(() =>
    this.service.habits().map((habit) => {
      const streak = streakOf(habit, this.today());
      const target = weeklyTarget(habit.schedule);
      return {
        habit,
        done: isDoneOn(habit, this.today()),
        schedule:
          target === 7 ? 'Every day' : target === 1 ? 'Once a week' : `${target} times a week`,
        current: countOf(streak.current, streak.unit),
        best: countOf(streak.best, streak.unit),
        total: countOf(habit.completedDays.length, 'day'),
      };
    }),
  );

  protected toggle(id: string, day: LocalDate): void {
    void this.service.toggle(id, day);
  }

  protected add(draft: HabitDraft): void {
    void this.service.add(draft);
    this.close();
  }

  protected edit(id: string, draft: HabitDraft): void {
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
