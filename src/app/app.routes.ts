import { Routes } from '@angular/router';
import { readableDataGuard } from '@ui/shared/readable-data.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  {
    path: 'today',
    canActivate: [readableDataGuard],
    title: 'Today · My dashboard',
    loadComponent: () => import('@ui/today/today.page').then((m) => m.TodayPage),
  },
  {
    path: 'habits',
    canActivate: [readableDataGuard],
    title: 'Habits · My dashboard',
    loadComponent: () => import('@ui/habits/habits.page').then((m) => m.HabitsPage),
  },
  {
    path: 'goals',
    canActivate: [readableDataGuard],
    title: 'Goals · My dashboard',
    loadComponent: () => import('@ui/goals/goals.page').then((m) => m.GoalsPage),
  },
  {
    path: 'settings',
    title: 'Settings · My dashboard',
    loadComponent: () => import('@ui/settings/settings.page').then((m) => m.SettingsPage),
  },
  { path: '**', redirectTo: 'today' },
];
