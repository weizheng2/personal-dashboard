import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { CLOCK } from '@shared/application/ports/clock';
import { STORAGE_SERVICE } from '@modules/dashboard/application/ports/storage.service';
import { LocalStorageService } from '@modules/dashboard/infrastructure/local-storage.service';
import { PERSISTENCE_SERVICE } from '@modules/settings/application/ports/persistence.service';
import { BrowserPersistenceService } from '@modules/settings/infrastructure/browser-persistence.service';
import { SystemClock } from '@shared/infrastructure/system-clock';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      // Staying on a page after going back keeps the history as it was.
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    { provide: STORAGE_SERVICE, useClass: LocalStorageService },
    { provide: PERSISTENCE_SERVICE, useClass: BrowserPersistenceService },
    { provide: CLOCK, useClass: SystemClock },
    provideAppInitializer(() => inject(DashboardStore).load()),
  ],
};
