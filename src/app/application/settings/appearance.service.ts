import { computed, inject, Injectable } from '@angular/core';
import { Accent, Theme } from '@domain/dashboard/dashboard';
import { DashboardStore } from '../dashboard/dashboard.store';

@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly store = inject(DashboardStore);

  readonly theme = computed(() => this.store.dashboard().theme);
  readonly accent = computed(() => this.store.dashboard().accent);

  async chooseTheme(theme: Theme): Promise<void> {
    await this.store.update((dashboard) => ({ ...dashboard, theme }));
  }

  async chooseAccent(accent: Accent): Promise<void> {
    await this.store.update((dashboard) => ({ ...dashboard, accent }));
  }
}
