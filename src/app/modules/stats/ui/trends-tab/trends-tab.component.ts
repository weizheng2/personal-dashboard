import { Component, computed, inject, input } from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { TrackerDay } from '@modules/trackers/domain/tracker-days';
import { describeTracker } from '@modules/trackers/ui/tracker-text';
import { countOf, formatShortDay } from '@shared/ui/format';
import { hasData } from '../../domain/connection';
import { pointsOf, Stats } from '../../domain/stats';
import { DoneDays } from '../done-days/done-days.component';
import { ChartLine, LineChart } from '../line-chart/line-chart.component';
import { ScoreTrend } from '../score-trend/score-trend.component';
import { describeChange, describeValue } from '../stats-text';

/**
 * Every habit over time: a graph of its own, because each has its own unit, or a box for each day
 * when it is done or not.
 */
@Component({
  selector: 'app-trends-tab',
  imports: [DoneDays, LineChart, ScoreTrend],
  templateUrl: './trends-tab.component.html',
  styleUrl: './trends-tab.component.css',
})
export class TrendsTab {
  private readonly tones = inject(TrackersService).tones;

  readonly stats = input.required<Stats>();

  protected readonly charts = computed(() => {
    const { dates, summary, previous, habits, amounts } = this.stats();
    const isYear = this.stats().period.kind === 'year';
    const before = new Map(previous.habits.map((habit) => [habit.tracker.id, habit]));
    return summary.habits.flatMap(({ tracker, days, average }, index) => {
      const metric = habits[index];
      if (!metric || !hasData(metric)) return [];
      const isTick = metric.kind === 'tick';
      const tone = this.tones().get(tracker.id) ?? 1;
      const points = pointsOf(this.stats(), amounts[index] ?? []);
      const line: ChartLine = { values: points.map(({ value }) => value), tone, look: 'area' };
      const last = before.get(tracker.id);
      const isEveryDay = tracker.schedule.kind === 'daily';
      return [
        {
          id: tracker.id,
          name: tracker.name,
          asked: describeTracker(tracker),
          figure: isTick ? describeDays(keptIn(days)) : describeValue(metric, average),
          change: isTick
            ? describeChange(
                keptIn(days),
                last && last.share !== null ? keptIn(last.days) : null,
                describeDays,
              )
            : describeChange(average, last?.average ?? null, (value) =>
                describeValue(metric, value),
              ),
          lines: [line],
          tone,
          done: isTick ? metric.values.map((value) => value === 1) : null,
          doneLabel: `${tracker.name}: done on ${keptIn(days)} of ${countOf(dates.length, 'day')}`,
          target: tracker.target.kind === 'check' || !isEveryDay ? null : tracker.target.amount,
          dates: points.map(({ first }) => first),
          texts: points.map(({ first, last, value }, day) => {
            if (isYear) {
              const text = value === null ? 'not logged' : `${describeValue(metric, value)} a day`;
              return `${formatShortDay(first)} to ${formatShortDay(last)}: ${text}`;
            }
            const logged = metric.values[day] ?? null;
            const text = logged === null ? 'not logged' : describeValue(metric, logged);
            return `${formatShortDay(first)}: ${text}`;
          }),
        },
      ];
    });
  });
}

function keptIn(days: readonly TrackerDay[]): number {
  return days.filter(({ isKept }) => isKept).length;
}

function describeDays(days: number): string {
  return countOf(days, 'day');
}
