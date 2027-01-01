import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { changeInPoints, countOf, formatPercent } from '@shared/ui/format';
import { connectionGrid, strongest } from '../../domain/connection';
import { known, sum } from '../../domain/statistics';
import { metricsOf, Stats } from '../../domain/stats';
import { ScoreTrend } from '../score-trend/score-trend.component';
import {
  describeChange,
  describeConnection,
  describeSpan,
  describeValue,
  signed,
} from '../stats-text';
import { WeekdayBars } from '../weekday-bars/weekday-bars.component';

const CONNECTIONS = 4;

/** The main figures, and every habit against the same time before. */
@Component({
  selector: 'app-summary-tab',
  imports: [RouterLink, ScoreTrend, WeekdayBars],
  templateUrl: './summary-tab.component.html',
  styleUrl: './summary-tab.component.css',
})
export class SummaryTab {
  private readonly tones = inject(TrackersService).tones;

  readonly stats = input.required<Stats>();

  protected readonly before = computed(() => describeSpan(this.stats().period.previous));

  protected readonly facts = computed(() => {
    const { summary, previous, dates, longestRun } = this.stats();
    const hadAny = previous.share !== null;
    return [
      {
        label: 'Habits kept',
        value: formatPercent(summary.share),
        note: describeChange(summary.share, previous.share, formatPercent),
      },
      {
        label: 'Average score',
        value: summary.averageScore?.toFixed(1) ?? '–',
        note: describeChange(summary.averageScore, previous.averageScore, (score) =>
          score.toFixed(1),
        ),
      },
      {
        label: 'Good days',
        value: String(summary.goodDates.length),
        note: `Of ${dates.length}. ${describeChange(
          summary.goodDates.length,
          hadAny ? previous.goodDates.length : null,
          String,
        )}`,
      },
      { label: 'Longest run', value: String(longestRun), note: 'Good days in a row' },
    ];
  });

  protected readonly rows = computed(() => {
    const { summary, previous, habits, runs } = this.stats();
    const before = new Map(previous.habits.map((habit) => [habit.tracker.id, habit.share]));
    return summary.habits.map(({ tracker, share, average, days }, index) => {
      const last = before.get(tracker.id) ?? null;
      const metric = habits[index];
      const run = runs.get(tracker.id);
      return {
        id: tracker.id,
        name: tracker.name,
        tone: this.tones().get(tracker.id),
        kept: formatPercent(share),
        last: formatPercent(last),
        change: changeInPoints(share, last),
        average: metric && average !== null ? describeValue(metric, average) : '–',
        total:
          tracker.target.kind !== 'check' && metric
            ? describeTotal(sum(known(metric.values)), tracker.target.unit)
            : countOf(days.filter(({ isKept }) => isKept).length, 'day'),
        run: run === undefined ? '–' : countOf(run, 'day'),
      };
    });
  });

  protected readonly connections = computed(() =>
    strongest(connectionGrid(metricsOf(this.stats()), 0), 0)
      .slice(0, CONNECTIONS)
      .map(({ x, y, correlation }) => {
        const r = correlation?.r ?? 0;
        return {
          id: `${x.id} ${y.id}`,
          text: describeConnection(x.name, y.name, r, 0),
          value: signed(r, 2),
        };
      }),
  );
}
