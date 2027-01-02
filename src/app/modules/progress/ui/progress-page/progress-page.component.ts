import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import { ProgressService } from '../../application/progress.service';
import { TodayService } from '@modules/today/application/today.service';
import { DayCard } from '@modules/today/ui/day-card/day-card.component';
import { toneAt } from '@modules/trackers/domain/tracker';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { isLocalDate, LocalDate } from '@shared/domain/local-date';
import { PeriodKind, shiftPeriod, startOf } from '@shared/domain/period';
import { changeInPoints, changeInScore, formatPercent, roundTo } from '@shared/ui/format';
import { PeriodHeader } from '@shared/ui/period-header/period-header.component';
import { PeriodHabits } from '../period-habits/period-habits.component';
import { ScoreCalendar } from '../score-calendar/score-calendar.component';
import { WeeklyReview } from '../weekly-review/weekly-review.component';
import { YearScores } from '../year-scores/year-scores.component';

@Component({
  selector: 'app-progress-page',
  imports: [DayCard, PeriodHabits, PeriodHeader, ScoreCalendar, WeeklyReview, YearScores],
  templateUrl: './progress-page.component.html',
  styleUrl: './progress-page.component.css',
})
export class ProgressPage {
  private readonly router = inject(Router);
  private readonly service = inject(ProgressService);
  protected readonly today = inject(TodayService).today;

  /** Both come from the address. */
  readonly kind = input<PeriodKind>('week');
  readonly day = input<string>();

  /** Any day of the period shown. */
  protected readonly shown = linkedSignal<LocalDate>(() => {
    const [day, today] = [this.day(), this.today()];
    return isLocalDate(day) && day < today ? day : today;
  });
  protected readonly first = computed(() => startOf(this.kind(), this.shown()));
  /** The day whose score is shown. */
  protected readonly chosen = linkedSignal<LocalDate | null>(() =>
    this.first() === startOf(this.kind(), this.today()) ? this.today() : null,
  );

  protected readonly summary = computed(() => this.service.summary(this.kind(), this.first()));
  protected readonly previous = computed(() =>
    this.service.summary(this.kind(), shiftPeriod(this.kind(), this.first(), -1)),
  );

  protected readonly facts = computed(() => {
    const [summary, previous] = [this.summary(), this.previous()];
    const score = (value: number | null) => (value === null ? '–' : String(roundTo(value, 1)));
    const before = (value: string) => `${value} the ${this.kind()} before`;
    return [
      {
        label: 'Average score',
        value: score(summary.averageScore),
        change: changeInScore(summary.averageScore, previous.averageScore),
        before: before(score(previous.averageScore)),
      },
      {
        label: 'Habits done',
        value: formatPercent(summary.share),
        change: changeInPoints(summary.share, previous.share),
        before: before(formatPercent(previous.share)),
      },
    ];
  });

  /** In the address too, so that it survives a reload and the back button returns to it. */
  protected show(day: LocalDate): void {
    this.shown.set(day);
    void this.router.navigate([], {
      queryParams: { day: day === this.today() ? null : day },
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  }

  protected readonly splits = computed(() =>
    this.summary().habits.flatMap(({ tracker, categories }) => {
      if (tracker.target.kind === 'check' || categories.length === 0) return [];
      const { unit } = tracker.target;
      const total = categories.reduce((sum, { amount }) => sum + amount, 0);
      return [
        {
          id: tracker.id,
          name: tracker.name,
          total: describeTotal(total, unit),
          categories: categories.map(({ name, amount }) => ({
            name,
            // By its place in the habit, so it keeps its colour when another one overtakes it.
            tone: toneAt(tracker.categories.findIndex((category) => category.name === name) + 1),
            text: describeTotal(amount, unit),
            percent: total === 0 ? 0 : (amount / total) * 100,
          })),
        },
      ];
    }),
  );
}
