import { Dashboard, DASHBOARD_VERSION } from '@domain/dashboard';
import { scheduleOf } from '@domain/habit';
import { addDays, LocalDate } from '@domain/local-date';

/** Invented data for a first visit. Personal data belongs in a backup file, not here. */
export function sampleDashboard(today: LocalDate): Dashboard {
  return {
    version: DASHBOARD_VERSION,
    theme: 'system',
    habits: [
      {
        id: 'sample-stretch',
        name: 'Stretch',
        color: 'coral',
        schedule: scheduleOf(7),
        completedDays: history(today, (ago) => ago > 0 && ago % 13 !== 9 && ago % 17 !== 12),
      },
      {
        id: 'sample-sketch',
        name: 'Sketch',
        color: 'blue',
        schedule: scheduleOf(3),
        completedDays: history(today, (ago) => ago % 7 === 1 || ago % 7 === 3 || ago % 5 === 2),
      },
      {
        id: 'sample-early-night',
        name: 'Early night',
        color: 'violet',
        schedule: scheduleOf(5),
        completedDays: history(today, (ago) => ago > 0 && ago % 7 !== 4 && ago % 9 !== 5),
      },
    ],
    goals: [
      {
        id: 'sample-trail',
        title: 'Walk a long trail',
        note: 'Four days, one backpack.',
        picture: 'peak',
        steps: steps('sample-trail', 3, [
          'Pick a route',
          'Break in the boots',
          'Do a full day walk',
          'Spend one night outdoors',
          'Walk the trail',
        ]),
      },
      {
        id: 'sample-garden',
        title: 'Grow a balcony garden',
        note: 'Herbs first, tomatoes later.',
        picture: 'garden',
        steps: steps('sample-garden', 1, [
          'Measure the balcony',
          'Buy pots and soil',
          'Sow the herbs',
          'Harvest something',
        ]),
      },
      {
        id: 'sample-stool',
        title: 'Build a wooden stool',
        note: '',
        picture: 'workshop',
        steps: steps('sample-stool', 2, ['Draw it', 'Cut the wood', 'Join the legs', 'Oil it']),
      },
    ],
  };
}

function history(today: LocalDate, isDone: (daysAgo: number) => boolean): LocalDate[] {
  return Array.from({ length: 84 }, (_, index) => 83 - index)
    .filter(isDone)
    .map((daysAgo) => addDays(today, -daysAgo));
}

function steps(goalId: string, done: number, titles: readonly string[]) {
  return titles.map((title, index) => ({
    id: `${goalId}-${index + 1}`,
    title,
    done: index < done,
  }));
}
