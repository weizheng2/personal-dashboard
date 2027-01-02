import { TestBed } from '@angular/core/testing';
import { InvalidDashboardError } from '@modules/dashboard/domain/dashboard.parser';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { localDate } from '@shared/domain/local-date';
import { BackupService } from '@modules/settings/application/backup.service';

describe('BackupService', () => {
  it('should name the export so that git ignores it', async () => {
    await setupApplication(aDashboard());
    expect(TestBed.inject(BackupService).createFile().name).toBe(
      'dashboard-2026-12-30-backup.json',
    );
  });

  it('should restore an exported dashboard', async () => {
    const { store } = await setupApplication(aDashboard());
    const service = TestBed.inject(BackupService);
    const { content } = service.createFile();
    await store.reset();
    await service.restore(service.read(content));
    expect(store.dashboard()).toEqual(aDashboard({ backedUpOn: localDate('2026-12-30') }));
  });

  it('should tell whether the browser keeps the data', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(BackupService);
    expect(service.isKept()).toBeNull();
    await service.keepData();
    expect(service.isKept()).toBe(true);
  });

  it.each(['not json', '{"version":1}'])('should reject %s and change nothing', async (content) => {
    const { store } = await setupApplication(aDashboard());
    expect(() => TestBed.inject(BackupService).read(content)).toThrow(InvalidDashboardError);
    expect(store.dashboard()).toEqual(aDashboard());
  });
});
