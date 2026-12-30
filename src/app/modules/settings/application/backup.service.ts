import { inject, Injectable } from '@angular/core';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { InvalidDashboardError, parseDashboard } from '@modules/dashboard/domain/dashboard.parser';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';

export interface BackupFile {
  readonly name: string;
  readonly content: string;
}

@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService).today;

  createFile(): BackupFile {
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
