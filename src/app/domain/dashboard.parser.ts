import { Dashboard, DASHBOARD_VERSION, THEMES } from './dashboard';
import { Goal, GOAL_PICTURES, GoalStep } from './goal';
import { Habit, HABIT_COLORS, Schedule, scheduleOf } from './habit';
import { isLocalDate, LocalDate } from './local-date';

export class InvalidDashboardError extends Error {
  override readonly name = 'InvalidDashboardError';
}

/** Turns untrusted JSON into a dashboard, or throws `InvalidDashboardError`. */
export function parseDashboard(value: unknown): Dashboard {
  const source = object(value, 'The file');
  if (source['version'] !== DASHBOARD_VERSION) {
    throw new InvalidDashboardError(`Only dashboard version ${DASHBOARD_VERSION} is supported.`);
  }
  return {
    version: DASHBOARD_VERSION,
    theme: oneOf(THEMES, source['theme'], 'theme'),
    habits: uniqueById(list(source['habits'], 'habits').map(parseHabit), 'habits'),
    goals: uniqueById(list(source['goals'], 'goals').map(parseGoal), 'goals'),
  };
}

function parseHabit(value: unknown, index: number): Habit {
  const path = `habits[${index}]`;
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    name: text(source['name'], `${path}.name`),
    color: oneOf(HABIT_COLORS, source['color'], `${path}.color`),
    schedule: parseSchedule(source['schedule'], `${path}.schedule`),
    completedDays: parseDays(source['completedDays'], `${path}.completedDays`),
  };
}

function parseSchedule(value: unknown, path: string): Schedule {
  const source = object(value, path);
  if (source['kind'] === 'daily') return { kind: 'daily' };
  const times = source['timesPerWeek'];
  if (source['kind'] !== 'weekly' || typeof times !== 'number') return fail(path, 'a schedule');
  try {
    return scheduleOf(times);
  } catch {
    return fail(path, 'a schedule from 1 to 7 times a week');
  }
}

function parseDays(value: unknown, path: string): LocalDate[] {
  const days = list(value, path).map((day, index) =>
    isLocalDate(day) ? day : fail(`${path}[${index}]`, 'a YYYY-MM-DD day'),
  );
  return [...new Set(days)].sort();
}

function parseGoal(value: unknown, index: number): Goal {
  const path = `goals[${index}]`;
  const source = object(value, path);
  const note = source['note'];
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    note: typeof note === 'string' ? note : fail(`${path}.note`, 'text'),
    picture: oneOf(GOAL_PICTURES, source['picture'], `${path}.picture`),
    steps: uniqueById(
      list(source['steps'], `${path}.steps`).map((step, i) =>
        parseStep(step, `${path}.steps[${i}]`),
      ),
      `${path}.steps`,
    ),
  };
}

function parseStep(value: unknown, path: string): GoalStep {
  const source = object(value, path);
  const done = source['done'];
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    done: typeof done === 'boolean' ? done : fail(`${path}.done`, 'true or false'),
  };
}

function object(value: unknown, path: string): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(path, 'an object');
}

function list(value: unknown, path: string): unknown[] {
  return Array.isArray(value) ? value : fail(path, 'a list');
}

function text(value: unknown, path: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fail(path, 'non-empty text');
}

function oneOf<T extends string>(options: readonly T[], value: unknown, path: string): T {
  return options.find((option) => option === value) ?? fail(path, `one of ${options.join(', ')}`);
}

function uniqueById<T extends { readonly id: string }>(items: T[], path: string): T[] {
  return new Set(items.map((item) => item.id)).size === items.length
    ? items
    : fail(path, 'a list without repeated ids');
}

function fail(path: string, expected: string): never {
  throw new InvalidDashboardError(`${path} should be ${expected}.`);
}
