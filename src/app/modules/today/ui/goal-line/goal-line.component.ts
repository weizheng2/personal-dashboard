import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GoalsService } from '@modules/goals/application/goals.service';
import { daysBetween } from '@shared/domain/local-date';
import { countOf } from '@shared/ui/format';
import { TodayService } from '../../application/today.service';

/** The goals that aren't finished, how far each is and what is behind it. */
@Component({
  selector: 'app-goal-line',
  host: { class: 'card', '[hidden]': 'hasGoals() && goals().length === 0' },
  imports: [RouterLink],
  templateUrl: './goal-line.component.html',
  styleUrl: './goal-line.component.css',
})
export class GoalLine {
  private readonly service = inject(GoalsService);
  private readonly today = inject(TodayService).today;

  protected readonly hasGoals = computed(() => this.service.goals().length > 0);
  protected readonly goals = computed(() =>
    this.service.goals().flatMap((goal) => {
      const ratio = this.service.progress().get(goal.id)?.ratio ?? 0;
      if (ratio === 1) return [];
      const isOnce = goal.measure.kind === 'once';
      const left = goal.due ? daysBetween(this.today(), goal.due) : -1;
      const due = left < 0 ? '' : left === 0 ? 'Due today' : countOf(left, 'day');
      return [
        {
          id: goal.id,
          title: goal.title,
          why: goal.whys.at(-1) ?? 'No why yet',
          percent: isOnce ? null : Math.floor(ratio * 100),
          due,
          dueTitle: left > 0 ? `${due} left` : due,
        },
      ];
    }),
  );
}
