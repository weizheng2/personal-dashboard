import { computed, inject, Injectable } from '@angular/core';
import { Theme } from '@domain/dashboard';
import { DashboardStore } from './dashboard.store';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly store = inject(DashboardStore);

  readonly theme = computed(() => this.store.dashboard().theme);

  async choose(theme: Theme): Promise<void> {
    await this.store.update((dashboard) => ({ ...dashboard, theme }));
  }
}
