import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TodayService } from '@modules/today/application/today.service';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { addDays, daysBetween, LocalDate } from '@shared/domain/local-date';
import { countOf, formatNearDay, formatPercent, formatShortDay, roundTo } from '@shared/ui/format';
import { StatsService } from '../../application/stats.service';
import { GoalPace, PaceStatus } from '../../domain/pace';
import { StatsPeriod } from '../../domain/stats-period';
import { ChartLine, LineChart } from '../line-chart/line-chart.component';
import { describeSpan } from '../stats-text';

const STATUS: Readonly<Record<PaceStatus, string>> = {
  done: 'Done',
  onTrack: 'On track',
  behind: 'Behind',
  late: 'Past its date',
  open: 'Open',
};

/** Whether each goal will be done in time at the current pace. */
@Component({
  selector: 'app-goals-tab',
  imports: [LineChart, RouterLink],
  templateUrl: './goals-tab.component.html',
  styleUrl: './goals-tab.component.css',
})
export class GoalsTab {
  private readonly service = inject(StatsService);
  private readonly today = inject(TodayService).today;

  readonly period = input.required<StatsPeriod>();

  private readonly paces = computed(() => this.service.paces(this.period()));
  protected readonly lately = computed(() => `Pace from ${describeSpan(this.period())}`);

  protected readonly rows = computed(() =>
    this.paces().map((pace) => {
      const { goal, progress, daysLeft, perWeek, finish, status } = pace;
      const describe = describerOf(pace);
      return {
        id: goal.id,
        name: goal.title,
        percent: progress.ratio * 100,
        done: formatPercent(progress.ratio),
        left: daysLeft === null ? 'No date' : daysLeft < 0 ? 'Over' : countOf(daysLeft, 'day'),
        needed: describeNeeded(pace),
        pace: perWeek === null ? '–' : describe(perWeek),
        finish: finish === null ? '–' : formatNearDay(finish, this.today()),
        status: STATUS[status],
      };
    }),
  );

  /** The goals that habits add up to, because the others don't say when a step was done. */
  protected readonly charts = computed(() =>
    this.paces()
      .filter(({ totals, progress }) => totals.length > 1 && progress.total > 0)
      .map((pace) => this.chartOf(pace)),
  );

  private chartOf(pace: GoalPace) {
    const { goal, progress, totals, perWeek, finish, status } = pace;
    const describe = describerOf(pace);
    const today = this.today();
    const first = totals[0]?.date ?? today;
    // Up to its date, or to the forecast when that is near enough to fit.
    const last = [goal.due, finish && daysBetween(today, finish) <= totals.length ? finish : null]
      .filter((day) => day !== null)
      .reduce((a, b) => (a > b ? a : b), today);
    const dates = Array.from({ length: daysBetween(first, last) + 1 }, (_, day) =>
      addDays(first, day),
    );
    const now = totals.at(-1)?.total ?? 0;
    const perDay = (perWeek ?? 0) / 7;
    // From today until it is done.
    const forecast = dates.map((date, day) => {
      const ahead = day - (totals.length - 1);
      const isOver = ahead < 0 || status === 'done' || (finish !== null && date > finish);
      return isOver ? null : Math.min(progress.total, now + perDay * ahead);
    });
    const actual = dates.map((_, day) => totals[day]?.total ?? null);
    const lines: ChartLine[] = [
      { values: actual, look: 'area' },
      { values: forecast, look: 'dashed' },
    ];
    return {
      id: goal.id,
      name: goal.title,
      text: describeFinish(pace, today),
      status: STATUS[status],
      dates,
      lines: pace.unit === 'min' ? lines.map(inHours) : lines,
      target: pace.unit === 'min' ? progress.total / 60 : progress.total,
      texts: dates.map((date, day) => {
        const [total, ahead] = [actual[day] ?? null, forecast[day] ?? null];
        const later = ahead === null ? 'done by then' : `${describe(ahead)} at this pace`;
        const text = total === null ? later : describe(total);
        return `${formatShortDay(date)}: ${text}`;
      }),
    };
  }
}

function describerOf({ goal, unit }: GoalPace): (amount: number) => string {
  const singular = goal.measure.kind === 'habits' ? 'day' : 'step';
  return (amount) =>
    unit === null
      ? countOf(roundTo(amount, 1), singular)
      : describeTotal(roundTo(amount, unit === 'min' ? 0 : 1), unit);
}

function describeFinish({ status, finish }: GoalPace, today: LocalDate): string {
  if (status === 'done') return 'Done';
  if (finish === null) return 'Nothing was added in this time, so there is no forecast';
  const day = formatNearDay(finish, today);
  return `At this pace it is done ${day === 'Tomorrow' ? 'tomorrow' : `on ${day}`}`;
}

/** "1 step in 8 weeks" when it is less than one a week. */
function describeNeeded(pace: GoalPace): string {
  const { needed, unit } = pace;
  if (needed === null) return '–';
  const weeks = Math.floor(1 / needed);
  return unit === null && weeks > 1
    ? `${describerOf(pace)(1)} in ${weeks} weeks`
    : describerOf(pace)(needed);
}

/** Minutes add up to numbers that are hard to read on a scale. */
function inHours(line: ChartLine): ChartLine {
  return { ...line, values: line.values.map((value) => (value === null ? null : value / 60)) };
}
