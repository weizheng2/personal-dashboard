import { computed, inject, Injectable } from '@angular/core';
import {
  Accent,
  MAX_HABIT_WIDTH,
  MIN_HABIT_WIDTH,
  Theme,
} from '@modules/dashboard/domain/dashboard';
import { ARTWORKS } from '../domain/artwork';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';

@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly store = inject(DashboardStore);

  readonly theme = computed(() => this.store.dashboard().theme);
  readonly accent = computed(() => this.store.dashboard().accent);
  readonly habitWidth = computed(() => this.store.dashboard().habitWidth);
  readonly artwork = computed(() => ({
    ...ARTWORKS[this.accent()],
    wide: `art/${this.accent()}-wide.avif`,
    small: `art/${this.accent()}-small.avif`,
  }));

  async chooseTheme(theme: Theme): Promise<void> {
    await this.store.update((dashboard) => ({ ...dashboard, theme }));
  }

  async chooseAccent(accent: Accent): Promise<void> {
    await this.store.update((dashboard) => ({ ...dashboard, accent }));
  }

  /** In rem, or `null` to let the page decide. */
  async setHabitWidth(width: number | null): Promise<void> {
    const habitWidth =
      width === null ? null : Math.max(MIN_HABIT_WIDTH, Math.min(MAX_HABIT_WIDTH, width));
    await this.store.update((dashboard) => ({ ...dashboard, habitWidth }));
  }
}
