import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { StatsService } from '../../application/stats.service';
import { StatsKind } from '../../domain/stats-period';
import { formatShortDate } from '@shared/ui/format';
import { ConnectionsTab } from '../connections-tab/connections-tab.component';
import { GoalsTab } from '../goals-tab/goals-tab.component';
import { LifeTab } from '../life-tab/life-tab.component';
import { StatsTab } from '../stats-tabs';
import { titleOf } from '../stats-text';
import { SummaryTab } from '../summary-tab/summary-tab.component';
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
    SummaryTab,
    TrendsTab,
    WeekdaysTab,
  ],
  templateUrl: './stats-page.component.html',
  styleUrl: './stats-page.component.css',
})
export class StatsPage {
  private readonly service = inject(StatsService);

  /** Comes from the address. */
  readonly tab = input<StatsTab>('summary');

  protected readonly tabs = [
    { path: 'summary', label: 'Summary' },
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

  protected readonly kind = signal<StatsKind>('quarter');
  /** How many periods before the latest one. */
  protected readonly back = signal(0);
  protected readonly period = computed(() => this.service.period(this.kind(), this.back()));
  protected readonly title = computed(() => titleOf(this.period()));
  /** The year, and how far it has come when it isn't over. */
  protected readonly note = computed(() => {
    const { kind, last, isPartial } = this.period();
    const year = kind === 'year' ? '' : last.slice(0, 4);
    return isPartial ? `${year} to ${formatShortDate(last)}`.trim() : year;
  });

  protected readonly stats = computed(() => this.service.over(this.period()));
  protected readonly hasData = computed(() => {
    const { share, averageScore } = this.stats().summary;
    return share !== null || averageScore !== null;
  });

  protected choose(kind: StatsKind): void {
    this.kind.set(kind);
    this.back.set(0);
  }
}
