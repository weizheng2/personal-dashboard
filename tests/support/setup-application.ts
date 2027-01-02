import { EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CLOCK } from '@shared/application/ports/clock';
import {
  STORAGE_SERVICE,
  StorageService,
} from '@modules/dashboard/application/ports/storage.service';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { InMemoryStorageService } from '@modules/dashboard/infrastructure/in-memory-storage.service';
import { PERSISTENCE_SERVICE } from '@modules/settings/application/ports/persistence.service';
import { FakePersistence } from './fake-persistence';
import { FixedClock } from './fixed-clock';

/** Real services on in-memory storage and a fixed clock, already loaded. */
export async function setupApplication(
  stored: Dashboard | null,
  storage: StorageService = new InMemoryStorageService(),
  providers: (Provider | EnvironmentProviders)[] = [],
) {
  const clock = new FixedClock();
  if (stored) await storage.save(stored);
  TestBed.configureTestingModule({
    providers: [
      { provide: STORAGE_SERVICE, useValue: storage },
      { provide: CLOCK, useValue: clock },
      { provide: PERSISTENCE_SERVICE, useClass: FakePersistence },
      ...providers,
    ],
  });
  const store = TestBed.inject(DashboardStore);
  await store.load();
  return { store, storage, clock };
}
