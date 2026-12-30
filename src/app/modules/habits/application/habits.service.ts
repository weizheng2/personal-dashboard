import { computed, inject, Injectable } from '@angular/core';
import { Habit, scheduleOf, toggleDay } from '../domain/habit';
import { LocalDate } from '@shared/domain/local-date';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';
import { TodayService } from '@modules/today/application/today.service';

export interface HabitDraft {
  readonly name: string;
  readonly timesPerWeek: number;
}

@Injectable({ providedIn: 'root' })
export class HabitsService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  readonly habits = computed(() => this.store.dashboard().habits);

  async toggle(id: string, day: LocalDate): Promise<void> {
    await this.change((habits) =>
      habits.map((habit) => (habit.id === id ? toggleDay(habit, day, this.today()) : habit)),
    );
  }

  async add(draft: HabitDraft): Promise<void> {
    if (!draft.name.trim()) return;
    await this.change((habits) => [
      ...habits,
      { id: newId(), completedDays: [], ...fromDraft(draft) },
    ]);
  }

  async edit(id: string, draft: HabitDraft): Promise<void> {
    if (!draft.name.trim()) return;
    await this.change((habits) =>
      habits.map((habit) => (habit.id === id ? { ...habit, ...fromDraft(draft) } : habit)),
    );
  }

  async remove(id: string): Promise<void> {
    await this.change((habits) => habits.filter((habit) => habit.id !== id));
  }

  private change(change: (habits: readonly Habit[]) => readonly Habit[]): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, habits: change(dashboard.habits) }));
  }
}

function fromDraft(draft: HabitDraft): Pick<Habit, 'name' | 'schedule'> {
  return {
    name: draft.name.trim(),
    schedule: scheduleOf(draft.timesPerWeek),
  };
}
