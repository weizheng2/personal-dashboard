import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { CLOCK } from '@shared/application/ports/clock';
import { STORAGE_SERVICE } from '@modules/dashboard/application/ports/storage.service';
import { LocalStorageService } from '@modules/dashboard/infrastructure/local-storage.service';
import { SystemClock } from '@shared/infrastructure/system-clock';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: STORAGE_SERVICE, useClass: LocalStorageService },
    { provide: CLOCK, useClass: SystemClock },
    provideAppInitializer(() => inject(DashboardStore).load()),
  ],
};
