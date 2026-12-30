import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { YearService } from '@modules/year/application/year.service';

const CLOCK_INTERVAL = 5_000;

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:visibilitychange)': 'refresh()' },
})
export class App {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService);
  private readonly appearance = inject(AppearanceService);

  protected readonly year = inject(YearService);
  protected readonly status = this.store.status;
  protected readonly saveFailed = this.store.saveFailed;

  private readonly deviceIsDark = signal(false);
  protected readonly isDark = computed(() => {
    const theme = this.appearance.theme();
    return theme === 'system' ? this.deviceIsDark() : theme === 'dark';
  });

  protected readonly links = [
    {
      path: '/today',
      label: 'Today',
      icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.5l2.75 2.75L16 9.5',
    },
    {
      path: '/habits',
      label: 'Habits',
      icon: 'M5 4h4v4H5zM15 4h4v4h-4zM5 10h4v4H5zM15 10h4v4h-4zM5 16h4v4H5zM15 16h4v4h-4z',
    },
    { path: '/week', label: 'Week', icon: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7' },
    {
      path: '/tasks',
      label: 'Tasks',
      icon: 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 6.5h8M12 13.5h8M4 20h16',
    },
    { path: '/goals', label: 'Goals', icon: 'M5 21V4M5 4.5h13l-3 4.250 3 4.250H5' },
    { path: '/year', label: 'Year', icon: 'M4 20v-6M9.3 20V9M14.7 20v-8M20 20V4' },
    { path: '/notes', label: 'Notes', icon: 'M5 3.5h14v11l-6 6H5zM13 20.5v-6h6M8.5 8.5h7' },
  ];

  constructor() {
    effect(() => {
      const { dataset } = document.documentElement;
      dataset['theme'] = this.appearance.theme();
      dataset['accent'] = this.appearance.accent();
    });
    const timer = setInterval(() => this.today.refresh(), CLOCK_INTERVAL);
    const device = matchMedia('(prefers-color-scheme: dark)');
    const follow = () => this.deviceIsDark.set(device.matches);
    follow();
    device.addEventListener('change', follow);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      device.removeEventListener('change', follow);
    });
  }

  protected switchTheme(): void {
    void this.appearance.chooseTheme(this.isDark() ? 'light' : 'dark');
  }

  protected refresh(): void {
    if (document.visibilityState !== 'visible') return;
    this.today.refresh();
    void this.store.refresh();
  }
}
