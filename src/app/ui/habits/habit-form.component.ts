import { Component, input, linkedSignal, output } from '@angular/core';
import { HabitDraft } from '@application/habits.service';
import { Habit, HABIT_COLORS, HabitColor, weeklyTarget } from '@domain/habit';
import { injectFocus } from '@ui/shared/inject-focus';

@Component({
  selector: 'app-habit-form',
  templateUrl: './habit-form.component.html',
  styleUrl: './habit-form.component.css',
})
export class HabitForm {
  readonly habit = input<Habit | null>(null);
  readonly suggestedColor = input<HabitColor>('blue');
  readonly saved = output<HabitDraft>();
  readonly cancelled = output();

  protected readonly colors = HABIT_COLORS;
  protected readonly times = [7, 6, 5, 4, 3, 2, 1];

  protected readonly name = linkedSignal(() => this.habit()?.name ?? '');
  protected readonly color = linkedSignal(() => this.habit()?.color ?? this.suggestedColor());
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
      color: this.color(),
      timesPerWeek: this.timesPerWeek(),
    });
  }
}
