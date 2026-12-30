import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { DashboardStore } from '@application/dashboard/dashboard.store';
import { CLOCK } from '@application/ports/clock';
import { STORAGE_SERVICE } from '@application/ports/storage.service';
import { LocalStorageService } from '@infrastructure/storage/local-storage.service';
import { SystemClock } from '@infrastructure/clock/system-clock';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: STORAGE_SERVICE, useClass: LocalStorageService },
    { provide: CLOCK, useClass: SystemClock },
    provideAppInitializer(() => inject(DashboardStore).load()),
  ],
};
