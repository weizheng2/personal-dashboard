import { Component, computed, input } from '@angular/core';
import { formatPercent } from '@shared/ui/format';
import { mean } from '../../domain/statistics';
import { Stats } from '../../domain/stats';
import { extremes, keptValues, weekdayMeans } from '../../domain/weekday';
import { LONG_WEEKDAYS, signed, WEEKDAYS } from '../stats-text';
import { WeekdayBars } from '../weekday-bars/weekday-bars.component';

/** Which days of the week are strong, and which ones slip. */
@Component({
  selector: 'app-weekdays-tab',
  imports: [WeekdayBars],
  templateUrl: './weekdays-tab.component.html',
  styleUrl: './weekdays-tab.component.css',
})
export class WeekdaysTab {
  readonly stats = input.required<Stats>();

  protected readonly weekdays = WEEKDAYS;

  private readonly scores = computed(() =>
    weekdayMeans(this.stats().dates, this.stats().score.values),
  );
  private readonly shares = computed(() => weekdayMeans(this.stats().dates, this.stats().shares));

  protected readonly facts = computed(() => {
    const [score, kept] = [extremes(this.scores()), extremes(this.shares())];
    const gap = (values: readonly (number | null)[]) => {
      const part = (from: number, to: number) =>
        mean(values.slice(from, to).filter((value) => value !== null));
      const [week, weekend] = [part(0, 5), part(5, 7)];
      return week === null || weekend === null ? null : weekend - week;
    };
    const keptGap = gap(this.shares());
    const scoreGap = gap(this.scores());
    return [
      {
        label: 'Best for habits',
        value: kept ? WEEKDAYS[kept.best] : '–',
        note: kept ? `${formatPercent(this.shares()[kept.best] ?? null)} done` : 'All the same',
      },
      {
        label: 'Best score',
        value: score ? WEEKDAYS[score.best] : '–',
        note: score ? `${this.scores()[score.best]?.toFixed(1)} on average` : 'No scores',
      },
      {
        label: 'Weekends',
        value: keptGap === null ? '–' : signed(keptGap * 100, 0, '%'),
        note:
          scoreGap === null
            ? 'Habits against weekdays'
            : `Habits against weekdays, score ${signed(scoreGap, 1)}`,
      },
    ];
  });

  protected readonly rows = computed(() => {
    const { dates, summary } = this.stats();
    const row = (id: string, name: string, values: readonly (number | null)[], max: number) => {
      const best = extremes(values)?.best;
      return {
        id,
        name,
        cells: values.map((value, index) => ({
          day: LONG_WEEKDAYS[index],
          text:
            value === null ? '–' : max === 1 ? String(Math.round(value * 100)) : value.toFixed(1),
          unit: value !== null && max === 1 ? '%' : '',
          strength: ((value ?? 0) / max) * 100,
          isBest: index === best,
        })),
      };
    };
    return [
      row('score', 'Day score', this.scores(), 10),
      row('kept', 'All habits', this.shares(), 1),
      ...summary.habits.map((habit) =>
        row(habit.tracker.id, habit.tracker.name, weekdayMeans(dates, keptValues(habit)), 1),
      ),
    ];
  });
}
