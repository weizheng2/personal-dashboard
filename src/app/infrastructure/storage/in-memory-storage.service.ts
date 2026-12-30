import { Injectable } from '@angular/core';
import { StorageService } from '@application/ports/storage.service';
import { Dashboard } from '@domain/dashboard/dashboard';

@Injectable()
export class InMemoryStorageService implements StorageService {
  private stored: Dashboard | null = null;

  async load(): Promise<Dashboard | null> {
    return this.stored;
  }

  async save(dashboard: Dashboard): Promise<void> {
    this.stored = dashboard;
  }

  async clear(): Promise<void> {
    this.stored = null;
  }
}
