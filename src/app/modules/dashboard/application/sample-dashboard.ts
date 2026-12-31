import { CalendarEvent } from '@modules/calendar/domain/calendar-event';
import { Dashboard, EMPTY_DASHBOARD } from '../domain/dashboard';
import { Balance } from '@modules/progress/domain/week-plan';
import { DayLog } from '@modules/today/domain/day-log';
import { Category, Entry, scheduleOf, Tracker } from '@modules/trackers/domain/tracker';
import { addDays, LocalDate, startOfWeek } from '@shared/domain/local-date';

const HISTORY_DAYS = 300;
const RECAPS = [
  '',
  'Slow morning, good afternoon.',
  'Long walk and an early night.',
  'Too many plans for one day.',
];
const PRACTICE: readonly Category[] = [
  { id: 'sample-guitar', name: 'Guitar' },
  { id: 'sample-drawing', name: 'Drawing' },
];

/** Invented data for a first visit. Personal data belongs in a backup file, not here. */
export function sampleDashboard(today: LocalDate): Dashboard {
  const monday = startOfWeek(today);
  return {
    ...EMPTY_DASHBOARD,
    trackers: [
      tracker('stretch', 'Stretch', {
        why: 'A back that never complains',
        status: 'focus',
        entries: log(today, (ago) => (ago > 0 && ago % 13 !== 9 && ago % 17 !== 12 ? 1 : null)),
      }),
      tracker('practice', 'Practice', {
        why: 'A little every day adds up',
        target: { kind: 'atLeast', amount: 20, unit: 'min', step: 5 },
        status: 'focus',
        categories: PRACTICE,
        entries: log(today, (ago) => (ago % 9 === 4 ? null : 10 + ((ago * 7) % 8) * 5), PRACTICE),
      }),
      tracker('coffee', 'Coffee', {
        why: 'Better sleep',
        status: 'focus',
        target: { kind: 'atMost', amount: 2, unit: 'cups', step: 1 },
        entries: log(today, (ago) => (ago % 11 === 6 ? null : (ago * 3) % 4)),
      }),
      tracker('sketch', 'Sketch', {
        schedule: scheduleOf(3),
        entries: log(today, (ago) => (ago % 7 === 1 || ago % 7 === 3 || ago % 5 === 2 ? 1 : null)),
      }),
      tracker('water', 'Water', {
        target: { kind: 'atLeast', amount: 8, unit: 'glasses', step: 1 },
        entries: log(today, (ago) => (ago === 0 ? 3 : 6 + ((ago * 3) % 5))),
      }),
      tracker('sleep', 'Sleep', {
        target: { kind: 'atLeast', amount: 7, unit: 'hours', step: 0.5 },
        entries: log(today, (ago) => 6.5 + ((ago * 5) % 4) / 2),
      }),
      tracker('move', 'Move', {
        target: { kind: 'atLeast', amount: 30, unit: 'min', step: 5 },
        entries: log(today, (ago) => 15 + ((ago * 7) % 5) * 10),
      }),
    ],
    goals: [
      {
        id: 'sample-trail',
        title: 'Walk a long trail',
        note: 'Four days, one backpack and no signal.',
        picture: 'peak',
        due: addDays(today, 160),
        measure: {
          kind: 'steps',
          steps: steps('sample-trail', 3, [
            'Pick a route',
            'Break in the boots',
            'Do a full day walk',
            'Spend one night outdoors',
            'Walk the trail',
          ]),
        },
      },
      {
        id: 'sample-garden',
        title: 'Grow a balcony garden',
        note: 'Herbs first, tomatoes later.',
        picture: 'garden',
        due: addDays(today, 90),
        measure: {
          kind: 'steps',
          steps: steps('sample-garden', 1, [
            'Measure the balcony',
            'Buy pots and soil',
            'Sow the herbs',
            'Harvest something',
          ]),
        },
      },
      {
        id: 'sample-stool',
        title: 'Build a wooden stool',
        note: '',
        picture: 'workshop',
        due: null,
        measure: {
          kind: 'steps',
          steps: steps('sample-stool', 2, ['Draw it', 'Cut the wood', 'Join the legs', 'Oil it']),
        },
      },
      {
        id: 'sample-hours',
        title: 'Practise for 150 hours',
        note: '',
        picture: 'home',
        due: addDays(today, 60),
        measure: {
          kind: 'habits',
          trackerIds: ['sample-practice'],
          amount: 9000,
          from: addDays(today, -300),
        },
      },
      {
        id: 'sample-race',
        title: 'Run 10 km without stopping',
        note: '',
        picture: 'track',
        due: null,
        measure: { kind: 'once', done: false },
      },
    ],
    events: [
      event('walk', 'Morning walk', today, 7 * 60, 45, 'daily'),
      event('pottery', 'Pottery class', addDays(monday, 1), 18 * 60 + 30, 120, 'weekly'),
      event('market', 'Farmers market', addDays(monday, 5), 10 * 60, 90, 'weekly'),
      event('lunch', 'Lunch in the park', today, 13 * 60, 60, 'never'),
      event('film', 'Film night', addDays(monday, 4), 20 * 60, 150, 'never'),
    ],
    days: Array.from({ length: 60 }, (_, index) => sampleDay(today, 60 - index)),
    weeks: [6, 5, 4, 3, 2, 1].map((weeksAgo) => ({
      monday: addDays(monday, -7 * weeksAgo),
      balance: sampleBalance(weeksAgo),
    })),
  };
}

function sampleBalance(weeksAgo: number): Balance {
  return {
    career: 7,
    health: 6 + (weeksAgo % 3),
    skills: 8,
    social: 5 + (weeksAgo % 2),
    love: 6,
    experiences: 3 + (weeksAgo % 4),
    finance: 5,
    happiness: 6 + (weeksAgo % 2),
  };
}

function sampleDay(today: LocalDate, daysAgo: number): DayLog {
  return {
    date: addDays(today, -daysAgo),
    score: 5 + ((daysAgo * 7) % 9) / 2,
    recap: RECAPS[daysAgo % RECAPS.length] ?? '',
  };
}

function tracker(id: string, name: string, details: Partial<Tracker>): Tracker {
  return {
    id: `sample-${id}`,
    name,
    why: '',
    target: { kind: 'check' },
    schedule: scheduleOf(7),
    status: 'active',
    categories: [],
    entries: [],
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
  return {
    id: `sample-event-${id}`,
    title,
    date,
    start,
    minutes,
    repeat,
    skippedDays: [],
    until: null,
  };
}

/** One entry a day, with the categories in turn. `null` leaves the day out. */
function log(
  today: LocalDate,
  amountOf: (daysAgo: number) => number | null,
  categories: readonly Category[] = [],
): Entry[] {
  return Array.from({ length: HISTORY_DAYS }, (_, index) => HISTORY_DAYS - 1 - index).flatMap(
    (daysAgo) => {
      const amount = amountOf(daysAgo);
      const categoryId = categories[daysAgo % categories.length]?.id ?? null;
      return amount === null ? [] : [{ date: addDays(today, -daysAgo), categoryId, amount }];
    },
  );
}

function steps(goalId: string, done: number, titles: readonly string[]) {
  return titles.map((title, index) => ({
    id: `${goalId}-${index + 1}`,
    title,
    done: index < done,
  }));
}
