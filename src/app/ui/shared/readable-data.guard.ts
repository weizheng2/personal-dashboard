import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DashboardStore } from '@application/dashboard/dashboard.store';

/** With unreadable data the only useful screen is Settings, where it can be replaced. */
export const readableDataGuard: CanActivateFn = () =>
  inject(DashboardStore).status() !== 'unreadable' || inject(Router).createUrlTree(['/settings']);
