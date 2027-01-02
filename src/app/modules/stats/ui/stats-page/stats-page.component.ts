import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { StatsService } from '../../application/stats.service';
import { periodsBack, STATS_KINDS, StatsKind } from '../../domain/stats-period';
import { TodayService } from '@modules/today/application/today.service';
import { isLocalDate } from '@shared/domain/local-date';
import { formatShortDate } from '@shared/ui/format';
import { ConnectionsTab } from '../connections-tab/connections-tab.component';
import { GoalsTab } from '../goals-tab/goals-tab.component';
import { LifeTab } from '../life-tab/life-tab.component';
import { StatsTab } from '../stats-tabs';
import { titleOf } from '../stats-text';
import { TrendsTab } from '../trends-tab/trends-tab.component';
import { WeekdaysTab } from '../weekdays-tab/weekdays-tab.component';

@Component({
  selector: 'app-stats-page',
  imports: [
    ConnectionsTab,
    GoalsTab,
    LifeTab,
    RouterLink,
    RouterLinkActive,
    TrendsTab,
    WeekdaysTab,
  ],
  templateUrl: './stats-page.component.html',
  styleUrl: './stats-page.component.css',
})
export class StatsPage {
  private readonly router = inject(Router);
  private readonly service = inject(StatsService);
  private readonly today = inject(TodayService).today;

  /** All come from the address. */
  readonly tab = input<StatsTab>('trends');
  readonly period = input<string>();
  readonly day = input<string>();

  protected readonly tabs = [
    { path: 'trends', label: 'Trends' },
    { path: 'weekdays', label: 'Weekdays' },
    { path: 'connections', label: 'Connections' },
    { path: 'life', label: 'Life' },
    { path: 'goals', label: 'Goals' },
  ] as const satisfies readonly { path: StatsTab; label: string }[];
  protected readonly kinds: readonly { readonly kind: StatsKind; readonly label: string }[] = [
    { kind: 'month', label: 'Month' },
    { kind: 'quarter', label: '3 months' },
    { kind: 'year', label: 'Year' },
  ];

  protected readonly kind = linkedSignal<StatsKind>(
    () => STATS_KINDS.find((kind) => kind === this.period()) ?? 'quarter',
  );
  /** How many periods before the latest one. */
  protected readonly back = linkedSignal(() => {
    const day = this.day();
    return isLocalDate(day) ? periodsBack(this.kind(), day, this.today()) : 0;
  });
  protected readonly shown = computed(() => this.service.period(this.kind(), this.back()));
  protected readonly title = computed(() => titleOf(this.shown()));
  /** The year, and how far it has come when it isn't over. */
  protected readonly note = computed(() => {
    const { kind, last, isPartial } = this.shown();
    const year = kind === 'year' ? '' : last.slice(0, 4);
    return isPartial ? `${year} to ${formatShortDate(last)}`.trim() : year;
  });

  protected readonly stats = computed(() => this.service.over(this.shown()));
  protected readonly hasData = computed(() => {
    const { share, averageScore } = this.stats().summary;
    return share !== null || averageScore !== null;
  });

  /** In the address too, as a day, so that it stays the same period as time goes on. */
  protected show(kind: StatsKind, back: number): void {
    this.kind.set(kind);
    this.back.set(back);
    void this.router.navigate([], {
      queryParams: { period: kind, day: back === 0 ? null : this.shown().first },
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  }
}
