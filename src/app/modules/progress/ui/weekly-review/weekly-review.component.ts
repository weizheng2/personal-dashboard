import { Component, computed, inject, input } from '@angular/core';
import { WeekService } from '../../application/week.service';
import { LocalDate } from '@shared/domain/local-date';
import { PeriodKind } from '@shared/domain/period';
import { countOf } from '@shared/ui/format';
import {
  averageBalance,
  BALANCE_AREAS,
  BalanceArea,
  summariseBalance,
} from '../../domain/week-plan';
import { BalanceRadar } from '../balance-radar/balance-radar.component';

const HEADINGS: Readonly<Record<PeriodKind, string>> = {
  week: 'Weekly review',
  month: 'Monthly review',
  year: 'Yearly review',
};

const TITLES: Readonly<Record<BalanceArea, string>> = {
  career: 'Career',
  health: 'Health',
  skills: 'Skills',
  social: 'Social',
  love: 'Love',
  experiences: 'Experiences',
  finance: 'Finance',
  happiness: 'Happiness Index',
};

/** Eight parts of life, rated each week. A month and a year show the average of their weeks. */
@Component({
  selector: 'app-weekly-review',
  imports: [BalanceRadar],
  templateUrl: './weekly-review.component.html',
  styleUrl: './weekly-review.component.css',
})
export class WeeklyReview {
  private readonly service = inject(WeekService);

  readonly kind = input.required<PeriodKind>();
  /** The first day of the week, month or year. */
  readonly first = input.required<LocalDate>();

  protected readonly areas = BALANCE_AREAS.map((id) => ({ id, title: TITLES[id] }));
  protected readonly heading = computed(() => HEADINGS[this.kind()]);
  protected readonly isWeek = computed(() => this.kind() === 'week');
  private readonly weeks = computed(() =>
    this.isWeek()
      ? [this.service.plan(this.first())]
      : this.service.ratedIn(this.kind(), this.first()),
  );
  protected readonly balance = computed(() => averageBalance(this.weeks()));
  protected readonly source = computed(() =>
    this.isWeek() ? '' : `, over ${countOf(this.weeks().length, 'week')}`,
  );
  protected readonly summary = computed(() => summariseBalance(this.balance()));

  protected rate(area: BalanceArea, value: string): void {
    void this.service.rate(this.first(), area, Number(value));
  }
}
