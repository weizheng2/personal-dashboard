import { Injectable } from '@angular/core';
import { StorageService } from '@application/ports/storage.service';
import { Dashboard } from '@domain/dashboard/dashboard';
import { parseDashboard } from '@domain/dashboard/dashboard.parser';

export const STORAGE_KEY = 'my-dashboard';

@Injectable()
export class LocalStorageService implements StorageService {
  async load(): Promise<Dashboard | null> {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? null : parseDashboard(JSON.parse(stored));
  }

  async save(dashboard: Dashboard): Promise<void> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dashboard));
  }

  async clear(): Promise<void> {
    localStorage.removeItem(STORAGE_KEY);
  }
}
