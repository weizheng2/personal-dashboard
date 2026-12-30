import { describeStorageContract } from '@testing/storage-contract';
import { InMemoryStorageService } from './in-memory-storage.service';
import { LocalStorageService, STORAGE_KEY } from './local-storage.service';

describeStorageContract('InMemoryStorageService', () => new InMemoryStorageService());

describeStorageContract('LocalStorageService', () => {
  localStorage.clear();
  return new LocalStorageService();
});

describe('LocalStorageService', () => {
  it.each(['{ broken', '{"version":99}'])('should reject unreadable data: %s', async (stored) => {
    localStorage.setItem(STORAGE_KEY, stored);
    await expect(new LocalStorageService().load()).rejects.toThrow();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(stored);
  });
});
