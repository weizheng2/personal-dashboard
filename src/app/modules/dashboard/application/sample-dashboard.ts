import { Dashboard, EMPTY_DASHBOARD } from '../domain/dashboard';
import { Balance } from '@modules/progress/domain/week-plan';
import { DayLog } from '@modules/today/domain/day-log';
import { Category, Entry, scheduleOf, toneAt, Tracker } from '@modules/trackers/domain/tracker';
import { addDays, LocalDate, startOfWeek } from '@shared/domain/local-date';

const HISTORY_DAYS = 400;
const WEEKS = 52;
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
        entries: log(today, (ago) => (ago > 0 && chance(ago, 1) < 0.8 ? 1 : null)),
      }),
      tracker('practice', 'Practice', {
        why: 'A little every day adds up',
        target: { kind: 'atLeast', amount: 20, unit: 'min', steps: [5, 10, 30] },
        status: 'focus',
        categories: PRACTICE,
        entries: log(today, practiceOn, PRACTICE),
      }),
      tracker('coffee', 'Coffee', {
        why: 'Better sleep',
        status: 'focus',
        target: { kind: 'atMost', amount: 2, unit: 'cups', steps: [1] },
        entries: log(today, coffeeOn),
      }),
      tracker('sketch', 'Sketch', {
        schedule: scheduleOf(3),
        entries: log(today, (ago) => (ago % 7 === 1 || ago % 7 === 3 || ago % 5 === 2 ? 1 : null)),
      }),
      tracker('water', 'Water', {
        target: { kind: 'atLeast', amount: 8, unit: 'glasses', steps: [1] },
        entries: log(today, (ago) => (ago === 0 ? 3 : 6 + ((ago * 3) % 5))),
      }),
      tracker('sleep', 'Sleep', {
        target: { kind: 'atLeast', amount: 7, unit: 'hours', steps: [0.5] },
        entries: log(today, sleepOn),
      }),
      tracker('move', 'Move', {
        target: { kind: 'atLeast', amount: 30, unit: 'min', steps: [5, 10, 30] },
        entries: log(today, moveOn),
      }),
    ].map((item, index) => ({ ...item, tone: toneAt(index) })),
    goals: [
      {
        id: 'sample-trail',
        title: 'Walk a long trail',
        note: 'Four days, one backpack and no signal.',
        whys: [
          'It is a few days without screens',
          'I think better outside',
          'A clear head makes better choices',
        ],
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
        whys: [],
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
        whys: [],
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
        whys: [],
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
        whys: [],
        due: null,
        measure: { kind: 'once', done: false },
      },
    ],
    todos: [
      { id: 'sample-todo-1', text: 'Book the dentist', doneOn: null },
      { id: 'sample-todo-2', text: 'Water the plants', doneOn: null },
    ],
    days: Array.from({ length: HISTORY_DAYS }, (_, index) =>
      sampleDay(today, HISTORY_DAYS - index),
    ),
    weeks: Array.from({ length: WEEKS }, (_, index) => WEEKS - index).map((weeksAgo) => ({
      monday: addDays(monday, -7 * weeksAgo),
      balance: sampleBalance(weeksAgo),
    })),
  };
}

function sampleBalance(weeksAgo: number): Balance {
  const rate = (middle: number, seed: number) =>
    middle + Math.round(chance(weeksAgo, seed) * 3) - 1;
  const [health, social, experiences] = [rate(6, 11), rate(5, 12), rate(5, 13)];
  return {
    career: rate(6, 14),
    health,
    skills: rate(7, 15),
    social,
    love: rate(6, 16),
    experiences,
    finance: rate(5, 17),
    happiness: Math.round((health + social + experiences) / 3) + 1,
  };
}

/** Looks random from 0 to 1, but is the same every time. */
function chance(index: number, seed: number): number {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

// Coffee costs sleep, and sleep and moving make a better day, so that Stats has something to find.

function coffeeOn(daysAgo: number): number {
  return Math.floor(chance(daysAgo, 2) * 4);
}

function sleepOn(daysAgo: number): number {
  return roundToHalf(8 - coffeeOn(daysAgo) * 0.4 + (chance(daysAgo, 3) - 0.5) * 2);
}

function moveOn(daysAgo: number): number {
  return 10 + Math.round((sleepOn(daysAgo) - 6 + chance(daysAgo, 4) * 4) * 2) * 5;
}

function practiceOn(daysAgo: number): number | null {
  const isBusy = daysAgo % 7 === 2 || chance(daysAgo, 5) < 0.1;
  return isBusy ? null : 10 + Math.round(chance(daysAgo, 6) * 8) * 5;
}

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

function sampleDay(today: LocalDate, daysAgo: number): DayLog {
  return {
    date: addDays(today, -daysAgo),
    score: roundToHalf(
      Math.min(
        10,
        3.5 + (sleepOn(daysAgo) - 6) * 0.9 + moveOn(daysAgo) / 30 + chance(daysAgo, 7) * 2.5,
      ),
    ),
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
    tone: 1,
    place: null,
    categories: [],
    entries: [],
    ...details,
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
