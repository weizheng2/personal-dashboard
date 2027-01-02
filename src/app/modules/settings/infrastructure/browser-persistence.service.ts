import { Injectable } from '@angular/core';
import { PersistenceService } from '../application/ports/persistence.service';

@Injectable()
export class BrowserPersistenceService implements PersistenceService {
  async keep(): Promise<boolean> {
    // Missing in old browsers, and on an address without https.
    const storage = navigator.storage as Partial<StorageManager> | undefined;
    return (await storage?.persist?.()) ?? false;
  }
}
