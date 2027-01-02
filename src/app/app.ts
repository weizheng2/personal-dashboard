import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { BackupService } from '@modules/settings/application/backup.service';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { TodayService } from '@modules/today/application/today.service';
import { AccentMenu } from '@modules/settings/ui/accent-menu/accent-menu.component';
import { PhoneMenu } from '@modules/settings/ui/phone-menu/phone-menu.component';
import { themeIconOf } from '@modules/settings/ui/theme-icon';
import { LeaveDialog } from '@shared/ui/leave-dialog/leave-dialog.component';

const CLOCK_INTERVAL = 60_000;

@Component({
  selector: 'app-root',
  imports: [AccentMenu, LeaveDialog, PhoneMenu, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:visibilitychange)': 'refresh()', '[class.scrolled]': 'isScrolled()' },
})
export class App {
  private readonly store = inject(DashboardStore);
  private readonly today = inject(TodayService);
  private readonly appearance = inject(AppearanceService);

  protected readonly status = this.store.status;
  protected readonly saveFailed = this.store.saveFailed;

  private readonly deviceIsDark = signal(false);
  protected readonly isDark = computed(() => {
    const theme = this.appearance.theme();
    return theme === 'system' ? this.deviceIsDark() : theme === 'dark';
  });

  protected readonly themeIcon = computed(() => themeIconOf(this.isDark()));

  /** Whether the page isn't at the top, for the bars that stay there. */
  protected readonly isScrolled = signal(false);

  protected readonly links = [
    {
      path: '/today',
      label: 'Today',
      icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.5l2.75 2.75L16 9.5',
    },
    { path: '/progress', label: 'Progress', icon: 'M4 20v-6M9.3 20V9M14.7 20v-8M20 20V4' },
    { path: '/goals', label: 'Goals', icon: 'M5 21V4M5 4.5h13l-3 4.250 3 4.250H5' },
    { path: '/stats', label: 'Stats', icon: 'M4 4v16h16M7.5 15.500l4-5 3.500 3 5-6.500' },
  ];

  constructor() {
    void inject(BackupService).keepData();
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
    const scroll = () => this.isScrolled.set(window.scrollY > 0);
    window.addEventListener('scroll', scroll, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      device.removeEventListener('change', follow);
      window.removeEventListener('scroll', scroll);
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
