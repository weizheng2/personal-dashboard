import { Component, computed, input, model } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LocalDate } from '../../domain/local-date';
import { daysOf, PERIOD_KINDS, PeriodKind, shiftPeriod, startOf } from '../../domain/period';
import { formatPeriod } from '../format';

/** Names the week, month or year shown, and moves to another one. */
@Component({
  selector: 'app-period-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './period-header.component.html',
  styleUrl: './period-header.component.css',
})
export class PeriodHeader {
  readonly kind = input.required<PeriodKind>();
  /** The path of the page, such as `/progress`. */
  readonly path = input.required<string>();
  readonly today = input.required<LocalDate>();
  /** Whether there is anything to see after today. */
  readonly hasFuture = input(true);
  /** Any day of the period shown. It is today whenever today is in it. */
  readonly day = model.required<LocalDate>();

  protected readonly tabs = computed(() =>
    PERIOD_KINDS.map((kind) => ({
      link: `${this.path()}/${kind}`,
      label: { week: 'Week', month: 'Month', year: 'Year' }[kind],
    })),
  );
  private readonly first = computed(() => startOf(this.kind(), this.day()));
  protected readonly title = computed(() => formatPeriod(this.kind(), this.first()));
  /** That of the last day, for a week that crosses into another year. */
  protected readonly year = computed(() =>
    this.kind() === 'year' ? '' : daysOf(this.kind(), this.first()).at(-1)?.slice(0, 4),
  );
  protected readonly isLast = computed(
    () => !this.hasFuture() && this.first() === startOf(this.kind(), this.today()),
  );

  protected move(amount: -1 | 1): void {
    const first = shiftPeriod(this.kind(), this.first(), amount);
    const hasToday = first === startOf(this.kind(), this.today());
    this.day.set(hasToday ? this.today() : first);
  }
}
