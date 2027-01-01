import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { ProgressService } from '../../application/progress.service';
import { TodayService } from '@modules/today/application/today.service';
import { DayCard } from '@modules/today/ui/day-card/day-card.component';
import { toneAt } from '@modules/trackers/domain/tracker';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { LocalDate } from '@shared/domain/local-date';
import { PeriodKind, shiftPeriod, startOf } from '@shared/domain/period';
import { formatPercent, roundTo } from '@shared/ui/format';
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
  private readonly service = inject(ProgressService);
  protected readonly today = inject(TodayService).today;

  /** Comes from the address. */
  readonly kind = input<PeriodKind>('week');

  protected readonly day = linkedSignal(() => this.today());
  protected readonly first = computed(() => startOf(this.kind(), this.day()));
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
    const hadAny = previous.share !== null || previous.averageScore !== null;
    return [
      {
        label: 'Good days',
        value: String(summary.goodDates.length),
        last: String(previous.goodDates.length),
      },
      {
        label: 'Average score',
        value: score(summary.averageScore),
        last: score(previous.averageScore),
      },
      {
        label: 'Habits kept',
        value: formatPercent(summary.share),
        last: formatPercent(previous.share),
      },
    ].map((fact) => ({ ...fact, last: hadAny ? fact.last : 'Nothing logged' }));
  });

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
