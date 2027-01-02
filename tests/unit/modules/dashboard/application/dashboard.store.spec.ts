import { parseDashboard } from '@modules/dashboard/domain/dashboard.parser';
import { InMemoryStorageService } from '@modules/dashboard/infrastructure/in-memory-storage.service';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';

describe('DashboardStore', () => {
  it('should start with two habits, nothing logged, and save it', async () => {
    const { store, storage } = await setupApplication(null);
    expect(store.status()).toBe('ready');
    expect(store.dashboard().trackers.map(({ name }) => name)).toEqual(['Exercise', 'Read']);
    expect(store.dashboard().trackers.flatMap(({ entries }) => entries)).toEqual([]);
    expect(store.dashboard()).toMatchObject({ goals: [], todos: [], days: [], weeks: [] });
    expect(await storage.load()).toEqual(store.dashboard());
    expect(parseDashboard(store.dashboard())).toEqual(store.dashboard());
  });

  it('should reset to valid sample data that ends today', async () => {
    const { store, clock } = await setupApplication(null);
    await store.reset();
    const { trackers, weeks } = store.dashboard();
    const last = trackers.flatMap(({ entries }) => entries.map(({ date }) => date)).sort();
    expect(last.at(-1)).toBe(clock.today());
    expect(weeks.length).toBeGreaterThan(0);
    expect(parseDashboard(store.dashboard())).toEqual(store.dashboard());
  });

  it('should load stored data', async () => {
    const { store } = await setupApplication(aDashboard({ theme: 'dark' }));
    expect(store.dashboard()).toEqual(aDashboard({ theme: 'dark' }));
  });

  it('should not overwrite unreadable data until it is replaced on purpose', async () => {
    const storage = new InMemoryStorageService();
    const save = vi.spyOn(storage, 'save');
    vi.spyOn(storage, 'load').mockRejectedValue(new Error('unreadable'));
    const { store } = await setupApplication(null, storage);

    await store.update((dashboard) => ({ ...dashboard, theme: 'dark' }));
    expect(store.status()).toBe('unreadable');
    expect(save).not.toHaveBeenCalled();

    await store.reset();
    expect(store.status()).toBe('ready');
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('should keep the change and report it when saving fails, then recover', async () => {
    const { store, storage } = await setupApplication(aDashboard());
    vi.spyOn(storage, 'save').mockRejectedValueOnce(new Error('full'));

    await store.update((dashboard) => ({ ...dashboard, theme: 'dark' }));
    expect(store.saveFailed()).toBe(true);
    await store.refresh();
    expect(store.dashboard().theme).toBe('dark');

    await store.update((dashboard) => ({ ...dashboard, theme: 'light' }));
    expect(store.saveFailed()).toBe(false);
  });

  it('should pick up changes saved by another tab', async () => {
    const { store, storage } = await setupApplication(aDashboard());
    await storage.save(aDashboard({ theme: 'dark' }));
    await store.refresh();
    expect(store.dashboard().theme).toBe('dark');
  });
});
