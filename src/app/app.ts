import { Component, DestroyRef, effect, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DashboardStore } from '@application/dashboard.store';
import { AppearanceService } from '@application/appearance.service';
import { TodayService } from '@application/today.service';

const MINUTE = 60_000;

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
  private readonly theme = inject(AppearanceService).theme;

  protected readonly status = this.store.status;
  protected readonly saveFailed = this.store.saveFailed;

  constructor() {
    effect(() => {
      document.documentElement.dataset['theme'] = this.theme();
    });
    const timer = setInterval(() => this.today.refresh(), MINUTE);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected refresh(): void {
    if (document.visibilityState !== 'visible') return;
    this.today.refresh();
    void this.store.refresh();
  }
}
