import { Component, computed, inject, input } from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { describeTracker } from '@modules/trackers/ui/tracker-text';
import { formatPercent, formatShortDay } from '@shared/ui/format';
import { hasData } from '../../domain/connection';
import { Stats } from '../../domain/stats';
import { ChartLine, LineChart } from '../line-chart/line-chart.component';
import { ScoreTrend } from '../score-trend/score-trend.component';
import { describeChange, describeValue } from '../stats-text';

/** Every habit over time in a graph of its own, because each has its own unit. */
@Component({
  selector: 'app-trends-tab',
  imports: [LineChart, ScoreTrend],
  templateUrl: './trends-tab.component.html',
  styleUrl: './trends-tab.component.css',
})
export class TrendsTab {
  private readonly tones = inject(TrackersService).tones;

  readonly stats = input.required<Stats>();

  protected readonly charts = computed(() => {
    const { period, dates, summary, previous, habits, trends } = this.stats();
    const before = new Map(previous.habits.map((habit) => [habit.tracker.id, habit]));
    return summary.habits.flatMap(({ tracker, share, average }, index) => {
      const metric = habits[index];
      if (!metric || !hasData(metric)) return [];
      const isTick = metric.kind === 'tick';
      const tone = this.tones().get(tracker.id) ?? 1;
      const trend = trends.habits[index] ?? [];
      const line: ChartLine = {
        values: isTick ? trend.map((value) => (value === null ? null : value * 100)) : trend,
        tone,
        look: 'area',
      };
      const last = before.get(tracker.id);
      const isEveryDay = tracker.schedule.kind === 'daily';
      return [
        {
          id: tracker.id,
          name: tracker.name,
          asked: describeTracker(tracker),
          figure: isTick ? formatPercent(share) : describeValue(metric, average),
          change: isTick
            ? describeChange(share, last?.share ?? null, formatPercent)
            : describeChange(average, last?.average ?? null, (value) =>
                describeValue(metric, value),
              ),
          // A single day is easy to tell from the next one until there are too many.
          lines:
            isTick || period.kind === 'year'
              ? [line]
              : [{ values: metric.values, tone, look: 'faint' as const }, line],
          max: isTick ? 100 : null,
          target: tracker.target.kind === 'check' || !isEveryDay ? null : tracker.target.amount,
          texts: dates.map((date, day) => {
            const value = metric.values[day] ?? null;
            const text = isTick ? (value ? 'done' : 'not done') : describeValue(metric, value);
            return `${formatShortDay(date)}: ${value === null ? 'not logged' : text}`;
          }),
        },
      ];
    });
  });
}
