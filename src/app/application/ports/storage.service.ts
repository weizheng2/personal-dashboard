import { InjectionToken } from '@angular/core';
import { Dashboard } from '@domain/dashboard/dashboard';

/** Where the dashboard is kept. Every adapter must pass `describeStorageContract`. */
export interface StorageService {
  /** Resolves to `null` when nothing is stored, and rejects when the data can't be read. */
  load(): Promise<Dashboard | null>;
  save(dashboard: Dashboard): Promise<void>;
  clear(): Promise<void>;
}

export const STORAGE_SERVICE = new InjectionToken<StorageService>('StorageService');
