import { Component, computed, inject, linkedSignal } from '@angular/core';
import { MonthService } from '../../application/month.service';
import { addMonths, startOfMonth } from '../../domain/month';
import { TodayService } from '@modules/today/application/today.service';
import { DayCard } from '@modules/today/ui/day-card/day-card.component';
import { ProgressTabs } from '@modules/year/ui/progress-tabs/progress-tabs.component';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { LocalDate } from '@shared/domain/local-date';
import { formatLongMonth, formatPercent, roundTo } from '@shared/ui/format';
import { MonthCalendar } from '../month-calendar/month-calendar.component';
import { MonthHabits } from '../month-habits/month-habits.component';

@Component({
  selector: 'app-month-page',
  imports: [DayCard, MonthCalendar, MonthHabits, ProgressTabs],
  templateUrl: './month-page.component.html',
  styleUrl: './month-page.component.css',
})
export class MonthPage {
  private readonly service = inject(MonthService);
  private readonly today = inject(TodayService).today;
  protected readonly current = computed(() => startOfMonth(this.today()));

  protected readonly first = linkedSignal(() => this.current());
  protected readonly isCurrent = computed(() => this.first() === this.current());
  protected readonly chosen = linkedSignal<LocalDate | null>(() =>
    this.isCurrent() ? this.today() : null,
  );

  protected readonly month = computed(() => this.service.month(this.first()));
  protected readonly previous = computed(() => this.service.month(addMonths(this.first(), -1)));
  protected readonly title = computed(() => formatLongMonth(this.first()));
  protected readonly year = computed(() => this.first().slice(0, 4));

  protected readonly facts = computed(() => {
    const [month, previous] = [this.month(), this.previous()];
    const score = (value: number | null) => (value === null ? '–' : String(roundTo(value, 1)));
    return [
      { label: 'Good days', value: String(month.goodDays), last: String(previous.goodDays) },
      {
        label: 'Average score',
        value: score(month.averageScore),
        last: score(previous.averageScore),
      },
      {
        label: 'Habits kept',
        value: formatPercent(month.share),
        last: formatPercent(previous.share),
      },
    ];
  });

  protected readonly splits = computed(() =>
    this.month().habits.flatMap(({ tracker, categories }) => {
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
            text: describeTotal(amount, unit),
            percent: (amount / total) * 100,
          })),
        },
      ];
    }),
  );

  protected move(months: -1 | 1): void {
    this.first.update((first) => addMonths(first, months));
  }
}
