import { inject, Injectable, signal } from '@angular/core';
import { Dashboard, DASHBOARD_VERSION } from '@domain/dashboard';
import { STORAGE_SERVICE } from './ports/storage.service';
import { sampleDashboard } from './sample-dashboard';
import { TodayService } from './today.service';

export type DashboardStatus = 'loading' | 'ready' | 'unreadable';

const EMPTY: Dashboard = { version: DASHBOARD_VERSION, theme: 'system', habits: [], goals: [] };

@Injectable({ providedIn: 'root' })
export class DashboardStore {
  private readonly storage = inject(STORAGE_SERVICE);
  private readonly today = inject(TodayService).today;

  private readonly state = signal(EMPTY);
  private readonly currentStatus = signal<DashboardStatus>('loading');
  private readonly lastSaveFailed = signal(false);
  private writes: Promise<void> = Promise.resolve();

  readonly dashboard = this.state.asReadonly();
  readonly status = this.currentStatus.asReadonly();
  readonly saveFailed = this.lastSaveFailed.asReadonly();

  async load(): Promise<void> {
    try {
      const stored = await this.storage.load();
      if (stored) {
        this.state.set(stored);
        this.currentStatus.set('ready');
      } else {
        await this.replace(sampleDashboard(this.today()));
      }
    } catch {
      this.currentStatus.set('unreadable');
    }
  }

  /** Picks up changes saved by another tab, unless this one has changes of its own. */
  async refresh(): Promise<void> {
    await this.writes;
    if (this.currentStatus() !== 'ready' || this.lastSaveFailed()) return;
    const before = this.state();
    const stored = await this.storage.load().catch(() => null);
    if (stored && this.state() === before) this.state.set(stored);
  }

  /** Does nothing until data is loaded, so unreadable data is never overwritten by accident. */
  async update(change: (dashboard: Dashboard) => Dashboard): Promise<void> {
    if (this.currentStatus() !== 'ready') return;
    await this.replace(change(this.state()));
  }

  async replace(dashboard: Dashboard): Promise<void> {
    this.state.set(dashboard);
    this.currentStatus.set('ready');
    this.writes = this.writes.then(() => this.save(dashboard));
    await this.writes;
  }

  async reset(): Promise<void> {
    await this.replace(sampleDashboard(this.today()));
  }

  private async save(dashboard: Dashboard): Promise<void> {
    try {
      await this.storage.save(dashboard);
      this.lastSaveFailed.set(false);
    } catch {
      this.lastSaveFailed.set(true);
    }
  }
}
