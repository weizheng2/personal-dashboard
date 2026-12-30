import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'today' },
  {
    path: 'today',
    title: 'Today · My dashboard',
    loadComponent: () => import('@ui/today/today.page').then((m) => m.TodayPage),
  },
  {
    path: 'habits',
    title: 'Habits · My dashboard',
    loadComponent: () => import('@ui/habits/habits.page').then((m) => m.HabitsPage),
  },
  {
    path: 'goals',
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
