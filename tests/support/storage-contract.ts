import { StorageService } from '@modules/dashboard/application/ports/storage.service';
import { aDashboard, aTracker, days, ticks } from './builders';

/** The behaviour every StorageService adapter must share. `create` returns an empty storage. */
export function describeStorageContract(name: string, create: () => StorageService): void {
  describe(`${name} as a StorageService`, () => {
    let storage: StorageService;

    beforeEach(() => {
      storage = create();
    });

    it('should resolve to null when nothing is stored', async () => {
      expect(await storage.load()).toBeNull();
    });

    it('should return what was saved', async () => {
      const dashboard = aDashboard({
        trackers: [aTracker({ entries: ticks(days('2026-12-30')) })],
      });
      await storage.save(dashboard);
      expect(await storage.load()).toEqual(dashboard);
    });

    it('should keep only the last save', async () => {
      await storage.save(aDashboard());
      await storage.save(aDashboard({ trackers: [], theme: 'dark' }));
      expect(await storage.load()).toEqual(aDashboard({ trackers: [], theme: 'dark' }));
    });

    it('should be empty after clearing', async () => {
      await storage.save(aDashboard());
      await storage.clear();
      expect(await storage.load()).toBeNull();
    });
  });
}
