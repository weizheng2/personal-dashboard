import { CalendarEvent } from '@domain/calendar/calendar-event';
import { Dashboard, EMPTY_DASHBOARD } from '@domain/dashboard/dashboard';
import { DayLog, emptyDay } from '@domain/today/day-log';
import { scheduleOf } from '@domain/habits/habit';
import { addDays, LocalDate, startOfWeek } from '@domain/dates/local-date';
import { Task } from '@domain/tasks/task';
import { UNRATED } from '@domain/week/week-plan';

const HISTORY_DAYS = 300;

/** Invented data for a first visit. Personal data belongs in a backup file, not here. */
export function sampleDashboard(today: LocalDate): Dashboard {
  const monday = startOfWeek(today);
  return {
    ...EMPTY_DASHBOARD,
    habits: [
      {
        id: 'sample-stretch',
        name: 'Stretch',
        schedule: scheduleOf(7),
        completedDays: history(today, (ago) => ago > 0 && ago % 13 !== 9 && ago % 17 !== 12),
      },
      {
        id: 'sample-sketch',
        name: 'Sketch',
        schedule: scheduleOf(3),
        completedDays: history(today, (ago) => ago % 7 === 1 || ago % 7 === 3 || ago % 5 === 2),
      },
      {
        id: 'sample-early-night',
        name: 'Early night',
        schedule: scheduleOf(5),
        completedDays: history(today, (ago) => ago > 0 && ago % 7 !== 4 && ago % 9 !== 5),
      },
    ],
    goals: [
      {
        id: 'sample-trail',
        title: 'Walk a long trail',
        note: 'Four days, one backpack and no signal.',
        picture: 'peak',
        due: addDays(today, 160),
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
        due: addDays(today, 90),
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
        due: null,
        steps: steps('sample-stool', 2, ['Draw it', 'Cut the wood', 'Join the legs', 'Oil it']),
      },
    ],
    tasks: [
      task('shelf', 'Order wood for the shelf', {
        project: 'Workshop',
        due: today,
        important: true,
      }),
      task('blades', 'Sharpen the plane', { project: 'Workshop', status: 'doing' }),
      task('sketch', 'Draw the shelf', {
        project: 'Workshop',
        status: 'done',
        doneOn: addDays(today, -2),
      }),
      task('route', 'Compare two trail maps', { project: 'Trail', due: addDays(today, 2) }),
      task('boots', 'Waterproof the boots', { project: 'Trail', due: addDays(today, 6) }),
      task('library', 'Return the library books', { due: addDays(today, 1) }),
    ],
    events: [
      event('walk', 'Morning walk', today, 7 * 60, 45, 'daily'),
      event('pottery', 'Pottery class', addDays(monday, 1), 18 * 60 + 30, 120, 'weekly'),
      event('market', 'Farmers market', addDays(monday, 5), 10 * 60, 90, 'weekly'),
      event('lunch', 'Lunch in the park', today, 13 * 60, 60, 'never'),
      event('film', 'Film night', addDays(monday, 4), 20 * 60, 150, 'never'),
    ],
    days: Array.from({ length: 14 }, (_, index) => sampleDay(today, 13 - index)),
    weeks: [
      {
        monday: addDays(monday, -7),
        focus: 'Finish the shelf drawing',
        balance: {
          health: 7,
          mind: 6,
          work: 7,
          money: 5,
          home: 8,
          people: 6,
          fun: 4,
          learning: 8,
        },
      },
      { monday, focus: 'Get outside every day', balance: UNRATED },
    ],
    notes: [
      {
        id: 'sample-note-films',
        title: 'Films to watch',
        text: 'Something with trains\nA good documentary about bread',
      },
      {
        id: 'sample-note-shelf',
        title: 'Shelf sizes',
        text: 'Alcove: 92 cm wide, 28 cm deep.\nLeave 2 cm on each side.',
      },
    ],
  };
}

function sampleDay(today: LocalDate, daysAgo: number): DayLog {
  const log = emptyDay(addDays(today, -daysAgo));
  if (daysAgo > 0) {
    return {
      ...log,
      water: 5 + ((daysAgo * 3) % 4),
      sleepHours: 6.5 + ((daysAgo * 5) % 4) / 2,
      moveMinutes: 15 + ((daysAgo * 7) % 5) * 8,
    };
  }
  return {
    ...log,
    water: 3,
    sleepHours: 7.5,
    moveMinutes: 20,
    priorities: [
      { title: 'Order wood for the shelf', done: false },
      { title: 'Walk before breakfast', done: true },
      { title: 'Call the garden centre', done: false },
    ],
  };
}

function task(id: string, title: string, details: Partial<Task>): Task {
  return {
    id: `sample-task-${id}`,
    title,
    status: 'todo',
    project: '',
    due: null,
    important: false,
    doneOn: null,
    ...details,
  };
}

function event(
  id: string,
  title: string,
  date: LocalDate,
  start: number,
  minutes: number,
  repeat: CalendarEvent['repeat'],
): CalendarEvent {
  return { id: `sample-event-${id}`, title, date, start, minutes, repeat, doneDays: [] };
}

function history(today: LocalDate, isDone: (daysAgo: number) => boolean): LocalDate[] {
  return Array.from({ length: HISTORY_DAYS }, (_, index) => HISTORY_DAYS - 1 - index)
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
