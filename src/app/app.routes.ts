import { CanMatchFn, Routes } from '@angular/router';
import { readableDataGuard } from '@modules/dashboard/ui/readable-data.guard';
import { PERIOD_KINDS } from '@shared/domain/period';

const isPeriod: CanMatchFn = (_, segments) =>
  PERIOD_KINDS.some((kind) => kind === segments[1]?.path);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  {
    path: 'today',
    canActivate: [readableDataGuard],
    title: 'Today · My dashboard',
    loadComponent: () =>
      import('@modules/today/ui/today-page/today-page.component').then((m) => m.TodayPage),
  },
  {
    path: 'goals',
    canActivate: [readableDataGuard],
    title: 'Goals · My dashboard',
    loadComponent: () =>
      import('@modules/goals/ui/goals-page/goals-page.component').then((m) => m.GoalsPage),
  },
  { path: 'calendar', pathMatch: 'full', redirectTo: 'calendar/week' },
  {
    path: 'calendar/:kind',
    canMatch: [isPeriod],
    canActivate: [readableDataGuard],
    title: 'Calendar · My dashboard',
    loadComponent: () =>
      import('@modules/calendar/ui/calendar-page/calendar-page.component').then(
        (m) => m.CalendarPage,
      ),
  },
  { path: 'progress', pathMatch: 'full', redirectTo: 'progress/week' },
  {
    path: 'progress/habits',
    canActivate: [readableDataGuard],
    title: 'Habits · My dashboard',
    loadComponent: () =>
      import('@modules/trackers/ui/trackers-page/trackers-page.component').then(
        (m) => m.TrackersPage,
      ),
  },
  {
    path: 'progress/:kind',
    canMatch: [isPeriod],
    canActivate: [readableDataGuard],
    title: 'Progress · My dashboard',
    loadComponent: () =>
      import('@modules/progress/ui/progress-page/progress-page.component').then(
        (m) => m.ProgressPage,
      ),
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
