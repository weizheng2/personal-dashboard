import { Component, input, linkedSignal, output } from '@angular/core';
import { HabitDraft } from '@application/habits/habits.service';
import { Habit, weeklyTarget } from '@domain/habits/habit';
import { injectFocus } from '@ui/shared/inject-focus';

@Component({
  selector: 'app-habit-form',
  templateUrl: './habit-form.component.html',
})
export class HabitForm {
  readonly habit = input<Habit | null>(null);
  readonly saved = output<HabitDraft>();
  readonly cancelled = output();

  protected readonly times = [7, 6, 5, 4, 3, 2, 1];

  protected readonly name = linkedSignal(() => this.habit()?.name ?? '');
  protected readonly timesPerWeek = linkedSignal(() => {
    const habit = this.habit();
    return habit ? weeklyTarget(habit.schedule) : 7;
  });

  constructor() {
    injectFocus()('input');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (!this.name().trim()) return;
    this.saved.emit({
      name: this.name(),
      timesPerWeek: this.timesPerWeek(),
    });
  }
}
