import { Component, computed, inject, signal } from '@angular/core';
import { AppearanceService } from '../../application/appearance.service';
import { BackupService } from '../../application/backup.service';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { Dashboard, Theme } from '@modules/dashboard/domain/dashboard';
import { InvalidDashboardError } from '@modules/dashboard/domain/dashboard.parser';
import { TodayService } from '@modules/today/application/today.service';
import { AccentPicker } from '../accent-picker/accent-picker.component';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { daysBetween } from '@shared/domain/local-date';
import { countOf, formatShortDate } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';

@Component({
  selector: 'app-settings-page',
  imports: [AccentPicker, ConfirmButton],
  templateUrl: './settings-page.component.html',
  styleUrl: './settings-page.component.css',
})
export class SettingsPage {
  private readonly backup = inject(BackupService);
  private readonly store = inject(DashboardStore);
  private readonly focus = injectFocus();
  private readonly today = inject(TodayService).today;
  private readonly appearance = inject(AppearanceService);

  protected readonly themes: readonly { value: Theme; label: string }[] = [
    { value: 'system', label: 'Same as device' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
  protected readonly theme = this.appearance.theme;
  protected readonly artwork = this.appearance.artwork;
  protected readonly hasData = computed(() => this.store.status() === 'ready');

  protected readonly isKept = this.backup.isKept;
  protected readonly lastBackup = computed(() => {
    const day = this.backup.lastOn();
    if (!day) return 'No backup yet';
    const ago = daysBetween(day, this.today());
    if (ago <= 1) return `Last backup ${ago === 1 ? 'yesterday' : 'today'}`;
    return `Last backup ${countOf(ago, 'day')} ago, on ${formatShortDate(day)}`;
  });

  protected readonly pending = signal<Dashboard | null>(null);
  protected readonly pendingText = computed(() => {
    const pending = this.pending();
    return pending
      ? `${countOf(pending.trackers.length, 'habit')} and ${countOf(pending.goals.length, 'goal')}`
      : '';
  });
  protected readonly message = signal('');
  protected readonly error = signal('');

  protected chooseTheme(theme: Theme): void {
    void this.appearance.chooseTheme(theme);
  }

  protected export(): void {
    const file = this.backup.createFile();
    const url = URL.createObjectURL(new Blob([file.content], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    // Some browsers cancel the download when the URL goes away in the same task.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.say(`Exported ${file.name}`);
  }

  protected async readFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    this.pending.set(null);
    this.say('');
    try {
      this.pending.set(this.backup.read(await file.text()));
    } catch (error) {
      const reason = error instanceof InvalidDashboardError ? error.message : 'Try another file.';
      this.error.set(`This backup can't be used, and nothing was changed. ${reason}`);
    } finally {
      input.value = '';
    }
  }

  protected async restore(dashboard: Dashboard): Promise<void> {
    await this.backup.restore(dashboard);
    this.closeImport();
    this.say('Backup imported');
  }

  protected closeImport(): void {
    this.pending.set(null);
    this.focus('input[type=file]');
  }

  protected async reset(): Promise<void> {
    await this.store.reset();
    this.pending.set(null);
    this.say('Sample data restored');
  }

  private say(message: string): void {
    this.message.set(message);
    this.error.set('');
  }
}
