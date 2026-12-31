import { Component, computed, input } from '@angular/core';
import { HabitDay, Month } from '../../domain/month';
import { Target } from '@modules/trackers/domain/tracker';
import { describeTotal, describeTracker } from '@modules/trackers/ui/tracker-text';
import {
  countOf,
  formatLongMonth,
  formatPercent,
  formatShortDay,
  roundTo,
} from '@shared/ui/format';

/** Every habit against every day of the month. */
@Component({
  selector: 'app-month-habits',
  host: { class: 'card' },
  templateUrl: './month-habits.component.html',
  styleUrl: './month-habits.component.css',
})
export class MonthHabits {
  readonly month = input.required<Month>();
  readonly previous = input.required<Month>();

  protected readonly before = computed(() => formatLongMonth(this.previous().first));
  protected readonly axis = computed(() =>
    this.month().days.map((_, index) => (index === 0 || (index + 1) % 5 === 0 ? index + 1 : '')),
  );

  protected readonly habits = computed(() =>
    this.month().habits.map(({ tracker, days, share, average, missedInARow }) => {
      const last = this.previous().habits.find((habit) => habit.tracker.id === tracker.id);
      const { target } = tracker;
      return {
        id: tracker.id,
        name: tracker.name,
        description: describeTracker(tracker),
        days: days.map((day) => ({ ...day, title: titleOf(day, target) })),
        summary: `Kept on ${countOf(days.filter((day) => day.isKept).length, 'day')}`,
        share: formatPercent(share),
        change: changeOf(share, last?.share ?? null),
        average:
          target.kind === 'check' || average === null
            ? '–'
            : describeTotal(roundTo(average, 1), target.unit),
        missed: missedInARow === null ? '–' : countOf(roundTo(missedInARow, 1), 'day'),
      };
    }),
  );
}

function titleOf({ date, amount, isKept, isFuture }: HabitDay, target: Target): string {
  if (isFuture) return '';
  const day = formatShortDay(date);
  if (target.kind === 'check') return `${day}: ${isKept ? 'done' : 'not done'}`;
  return `${day}: ${amount === null ? 'not logged' : `${amount} ${target.unit}`}`;
}

/** The difference in points, such as "+6". */
function changeOf(share: number | null, last: number | null): string {
  if (share === null || last === null) return '';
  const points = Math.round(share * 100) - Math.round(last * 100);
  if (points === 0) return 'same';
  return points > 0 ? `+${points}` : `−${-points}`;
}
