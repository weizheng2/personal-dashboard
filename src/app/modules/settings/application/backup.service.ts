import { computed, inject, Injectable, signal } from '@angular/core';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { InvalidDashboardError, parseDashboard } from '@modules/dashboard/domain/dashboard.parser';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { PERSISTENCE_SERVICE } from './ports/persistence.service';

export interface BackupFile {
  readonly name: string;
  readonly content: string;
}

@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  private readonly persistence = inject(PERSISTENCE_SERVICE);

  readonly lastOn = computed(() => this.store.dashboard().backedUpOn);

  private readonly kept = signal<boolean | null>(null);
  /** Whether the browser keeps the data until it is cleared by hand, or `null` until it answers. */
  readonly isKept = this.kept.asReadonly();

  async keepData(): Promise<void> {
    this.kept.set(await this.persistence.keep().catch(() => false));
  }

  createFile(): BackupFile {
    void this.store.update((dashboard) => ({ ...dashboard, backedUpOn: this.today() }));
    return {
      // Git ignores *-backup.json, which keeps personal data out of the repository.
      name: `dashboard-${this.today()}-backup.json`,
      content: JSON.stringify(this.store.dashboard(), null, 2),
    };
  }

  /** Checks a backup without changing anything. Throws `InvalidDashboardError`. */
  read(content: string): Dashboard {
    let json: unknown;
    try {
      json = JSON.parse(content);
    } catch {
      throw new InvalidDashboardError('The file is not valid JSON.');
    }
    return parseDashboard(json);
  }

  async restore(dashboard: Dashboard): Promise<void> {
    await this.store.replace(dashboard);
  }
}
