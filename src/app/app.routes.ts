import { CanMatchFn, Routes } from '@angular/router';
import { readableDataGuard } from '@modules/dashboard/ui/readable-data.guard';
import { STATS_TABS } from '@modules/stats/ui/stats-tabs';
import { PERIOD_KINDS } from '@shared/domain/period';
import { unsavedGuard } from '@shared/ui/unsaved/unsaved.guard';

const isStatsTab: CanMatchFn = (_, segments) => STATS_TABS.some((tab) => tab === segments[1]?.path);

const isPeriod: CanMatchFn = (_, segments) =>
  PERIOD_KINDS.some((kind) => kind === segments[1]?.path);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  {
    path: 'today',
    canActivate: [readableDataGuard],
    canDeactivate: [unsavedGuard],
    title: 'Today · My dashboard',
    loadComponent: () =>
      import('@modules/today/ui/today-page/today-page.component').then((m) => m.TodayPage),
  },
  {
    path: 'goals',
    canActivate: [readableDataGuard],
    canDeactivate: [unsavedGuard],
    title: 'Goals · My dashboard',
    loadComponent: () =>
      import('@modules/goals/ui/goals-page/goals-page.component').then((m) => m.GoalsPage),
  },
  { path: 'progress', pathMatch: 'full', redirectTo: 'progress/week' },
  {
    path: 'progress/:kind',
    canMatch: [isPeriod],
    canActivate: [readableDataGuard],
    canDeactivate: [unsavedGuard],
    title: 'Progress · My dashboard',
    loadComponent: () =>
      import('@modules/progress/ui/progress-page/progress-page.component').then(
        (m) => m.ProgressPage,
      ),
  },
  { path: 'stats', pathMatch: 'full', redirectTo: 'stats/trends' },
  {
    path: 'stats/:tab',
    canMatch: [isStatsTab],
    canActivate: [readableDataGuard],
    title: 'Stats · My dashboard',
    loadComponent: () =>
      import('@modules/stats/ui/stats-page/stats-page.component').then((m) => m.StatsPage),
  },
  {
    path: 'settings',
    title: 'Settings · My dashboard',
    loadComponent: () =>
      import('@modules/settings/ui/settings-page/settings-page.component').then(
        (m) => m.SettingsPage,
      ),
  },
  { path: '**', redirectTo: 'today' },
];
