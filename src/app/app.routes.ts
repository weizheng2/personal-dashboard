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
      import('@modules/habits/ui/habits-page/habits-page.component').then((m) => m.HabitsPage),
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
  {
    path: 'tasks',
    canActivate: [readableDataGuard],
    title: 'Tasks · My dashboard',
    loadComponent: () =>
      import('@modules/tasks/ui/tasks-page/tasks-page.component').then((m) => m.TasksPage),
  },
  {
    path: 'year',
    canActivate: [readableDataGuard],
    title: 'Year · My dashboard',
    loadComponent: () =>
      import('@modules/year/ui/year-page/year-page.component').then((m) => m.YearPage),
  },
  {
    path: 'notes',
    canActivate: [readableDataGuard],
    title: 'Notes · My dashboard',
    loadComponent: () =>
      import('@modules/notes/ui/notes-page/notes-page.component').then((m) => m.NotesPage),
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
