import { Component, computed, inject, input } from '@angular/core';
import { DayLogService } from '@modules/today/application/day-log.service';
import { YearService } from '@modules/year/application/year.service';
import { YearGrid } from '@modules/year/ui/year-grid/year-grid.component';
import { LocalDate } from '@shared/domain/local-date';
import { countOf, formatLongMonth } from '@shared/ui/format';

/** How each day of a year felt. */
@Component({
  selector: 'app-year-scores',
  imports: [YearGrid],
  host: { class: 'card' },
  templateUrl: './year-scores.component.html',
})
export class YearScores {
  private readonly service = inject(YearService);
  private readonly written = inject(DayLogService).written;

  readonly first = input.required<LocalDate>();

  protected readonly year = computed(() => this.service.year(Number(this.first().slice(0, 4))));
  protected readonly scores = computed(
    () =>
      new Map(this.written().flatMap(({ date, score }) => (score === null ? [] : [[date, score]]))),
  );
  /** The boxes in words, for screen readers. */
  protected readonly months = computed(() =>
    this.year().months.flatMap((days) => {
      const [first] = days;
      if (!first) return [];
      const scores = days.flatMap(({ date }) => this.scores().get(date) ?? []);
      const total = scores.reduce((sum, score) => sum + score, 0);
      const average = scores.length === 0 ? '' : `, ${(total / scores.length).toFixed(1)} average`;
      return [`${formatLongMonth(first.date)}: ${countOf(scores.length, 'score')}${average}`];
    }),
  );
}
