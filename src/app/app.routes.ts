import { Routes } from '@angular/router';
import { readableDataGuard } from '@modules/dashboard/ui/readable-data.guard';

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
    path: 'habits',
    canActivate: [readableDataGuard],
    title: 'Habits · My dashboard',
    loadComponent: () =>
      import('@modules/trackers/ui/trackers-page/trackers-page.component').then(
        (m) => m.TrackersPage,
      ),
  },
  {
    path: 'goals',
    canActivate: [readableDataGuard],
    title: 'Goals · My dashboard',
    loadComponent: () =>
      import('@modules/goals/ui/goals-page/goals-page.component').then((m) => m.GoalsPage),
  },
  {
    path: 'week',
    canActivate: [readableDataGuard],
    title: 'Week · My dashboard',
    loadComponent: () =>
      import('@modules/week/ui/week-page/week-page.component').then((m) => m.WeekPage),
  },
  { path: 'progress', pathMatch: 'full', redirectTo: 'progress/month' },
  {
    path: 'progress/month',
    canActivate: [readableDataGuard],
    title: 'Month · My dashboard',
    loadComponent: () =>
      import('@modules/month/ui/month-page/month-page.component').then((m) => m.MonthPage),
  },
  {
    path: 'progress/year',
    canActivate: [readableDataGuard],
    title: 'Year · My dashboard',
    loadComponent: () =>
      import('@modules/year/ui/year-page/year-page.component').then((m) => m.YearPage),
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
