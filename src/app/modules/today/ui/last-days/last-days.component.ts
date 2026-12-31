import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DayLogService } from '../../application/day-log.service';
import { TodayService } from '../../application/today.service';
import { MAX_SCORE } from '../../domain/day-log';
import { YearService } from '@modules/year/application/year.service';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { formatNearDay } from '@shared/ui/format';

const DAYS = 14;

/**
 * How each day felt and how many habits were kept, on one scale so the two can be compared.
 * Choosing a day opens it.
 */
@Component({
  selector: 'app-last-days',
  imports: [RouterLink],
  host: { class: 'card' },
  templateUrl: './last-days.component.html',
  styleUrl: './last-days.component.css',
})
export class LastDays {
  private readonly today = inject(TodayService).today;
  private readonly logs = inject(DayLogService);
  private readonly year = inject(YearService);

  readonly chosen = input<LocalDate | null>(null);
  readonly dayChosen = output<LocalDate>();

  protected readonly days = computed(() =>
    Array.from({ length: DAYS }, (_, index) => {
      const date = addDays(this.today(), index - DAYS + 1);
      const { score, recap } = this.logs.on(date);
      const { done, total } = this.year.on(date);
      const name = formatNearDay(date, this.today());
      return {
        date,
        number: Number(date.slice(8)),
        score: score === null ? null : (score / MAX_SCORE) * 100,
        habits: total === 0 ? null : (done / total) * 100,
        text: `${name}: ${score === null ? 'no score' : `score ${score}`}, ${done} of ${total} habits`,
        recap,
      };
    }),
  );

  protected readonly lines = computed(() => {
    const days = this.days();
    return {
      score: pathOf(days.map((day) => day.score)),
      area: areaOf(days.map((day) => day.score)),
      // Today isn't over, so the line doesn't drop to what is kept so far.
      habits: pathOf(days.slice(0, -1).map((day) => day.habits)),
    };
  });

  protected readonly pointed = signal<LocalDate | null>(null);
  /** The day pointed at, the one that is open, or yesterday. */
  protected readonly shown = computed(() => {
    const date = this.pointed() ?? this.chosen() ?? addDays(this.today(), -1);
    return this.days().find((day) => day.date === date) ?? null;
  });
}

/** A line through heights from 0 to 100, one unit apart, that breaks where there is none. */
function pathOf(heights: readonly (number | null)[]): string {
  return heights
    .map((height, index) => {
      if (height === null) return '';
      const isStart = (heights[index - 1] ?? null) === null;
      return `${isStart ? 'M' : 'L'}${index + 0.5} ${100 - height}`;
    })
    .join('');
}

/** The space under the same line, closed at the bottom of each part. */
function areaOf(heights: readonly (number | null)[]): string {
  return heights
    .map((height, index) => {
      if (height === null) return '';
      const x = index + 0.5;
      const isStart = (heights[index - 1] ?? null) === null;
      const isEnd = (heights[index + 1] ?? null) === null;
      return `${isStart ? `M${x} 100` : ''}L${x} ${100 - height}${isEnd ? `L${x} 100Z` : ''}`;
    })
    .join('');
}
