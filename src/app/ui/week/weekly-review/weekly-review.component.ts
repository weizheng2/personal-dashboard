import { Component, computed, inject, input } from '@angular/core';
import { WeekService } from '@application/week/week.service';
import { LocalDate } from '@domain/dates/local-date';
import { BALANCE_AREAS, BalanceArea, summariseBalance } from '@domain/week/week-plan';
import { BalanceRadar } from '@ui/shared/balance-radar/balance-radar.component';

@Component({
  selector: 'app-weekly-review',
  imports: [BalanceRadar],
  templateUrl: './weekly-review.component.html',
  styleUrl: './weekly-review.component.css',
})
export class WeeklyReview {
  private readonly service = inject(WeekService);

  readonly monday = input.required<LocalDate>();

  protected readonly areas = BALANCE_AREAS;
  protected readonly balance = computed(() => this.service.plan(this.monday()).balance);
  protected readonly summary = computed(() => summariseBalance(this.balance()));

  protected rate(area: BalanceArea, value: string): void {
    void this.service.rate(this.monday(), area, Number(value));
  }
}
