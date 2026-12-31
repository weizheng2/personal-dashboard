import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { TodayService } from '@modules/today/application/today.service';
import { YearService } from '../../application/year.service';
import { localDate } from '@shared/domain/local-date';
import { streakOf } from '@modules/trackers/domain/streak';
import { keptDays } from '@modules/trackers/domain/tracker';
import { countOf, formatLongMonth } from '@shared/ui/format';
import { DayLogService } from '@modules/today/application/day-log.service';
import { ProgressTabs } from '../progress-tabs/progress-tabs.component';
import { YearGrid } from '../year-grid/year-grid.component';

@Component({
  selector: 'app-year-page',
  imports: [ProgressTabs, YearGrid],
  templateUrl: './year-page.component.html',
  styleUrl: './year-page.component.css',
})
export class YearPage {
  private readonly service = inject(YearService);
  private readonly trackers = inject(TrackersService).trackers;
  private readonly today = inject(TodayService).today;

  private readonly written = inject(DayLogService).written;

  protected readonly shown = linkedSignal(() => this.service.currentYear());
  protected readonly isCurrent = computed(() => this.shown() === this.service.currentYear());
  protected readonly year = computed(() => this.service.year(this.shown()));
  protected readonly title = computed(() => countOf(this.year().goodDays, 'good day'));

  /** The boxes in words, for screen readers. */
  protected readonly months = computed(() =>
    this.year().months.map((days, index) => {
      const first = localDate(`${this.shown()}-${String(index + 1).padStart(2, '0')}-01`);
      return `${formatLongMonth(first)}: ${countOf(days.filter((day) => day.isGood).length, 'good day')}`;
    }),
  );

  protected readonly showsScores = signal(false);
  protected readonly scores = computed(() =>
    this.showsScores()
      ? new Map(
          this.written().flatMap(({ date, score }) => (score === null ? [] : [[date, score]])),
        )
      : null,
  );

  protected readonly totals = computed(() =>
    this.trackers().map((tracker) => {
      const days = keptDays(tracker).filter((day) => day.startsWith(`${this.shown()}-`)).length;
      const { best, unit } = streakOf(tracker, this.today());
      return { id: tracker.id, name: tracker.name, days, best: countOf(best, unit) };
    }),
  );
}
