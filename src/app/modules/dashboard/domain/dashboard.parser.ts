import { CalendarEvent, MINUTES_PER_DAY, REPEATS } from '@modules/week/domain/calendar-event';
import { ACCENTS, Dashboard, DASHBOARD_VERSION, EMPTY_DASHBOARD, THEMES } from './dashboard';
import { DayLog, PRIORITIES, Priority, TRACKER_LIMITS } from '@modules/today/domain/day-log';
import { Goal, GOAL_PICTURES, GoalStep } from '@modules/goals/domain/goal';
import { Habit, Schedule, scheduleOf } from '@modules/habits/domain/habit';
import { isLocalDate, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { Task, TASK_STATUSES } from '@modules/tasks/domain/task';
import { Balance, BALANCE_AREAS, UNRATED, WeekPlan } from '@modules/week/domain/week-plan';

type Source = Record<string, unknown>;

export class InvalidDashboardError extends Error {
  override readonly name = 'InvalidDashboardError';
}

/** Turns untrusted JSON into a dashboard, or throws `InvalidDashboardError`. */
export function parseDashboard(value: unknown): Dashboard {
  const source = upgrade(object(value, 'The file'));
  return {
    version: DASHBOARD_VERSION,
    theme: oneOf(THEMES, source['theme'], 'theme'),
    accent: oneOf(ACCENTS, source['accent'], 'accent'),
    habits: withIds(source['habits'], 'habits', parseHabit),
    goals: withIds(source['goals'], 'goals', parseGoal),
    tasks: withIds(source['tasks'], 'tasks', parseTask),
    events: withIds(source['events'], 'events', parseEvent),
    days: unique(each(source['days'], 'days', parseDayLog), (log) => log.date, 'days'),
    weeks: unique(each(source['weeks'], 'weeks', parseWeek), (week) => week.monday, 'weeks'),
  };
}

/**
 * Brings older data up to date (ADR-006). Version 1 only had habits and goals. Version 2 also had a
 * focus for each week, and versions 2 and 3 had notes. Both are dropped with every other unknown
 * property. Versions 2 to 4 rated other parts of life. Up to version 5 events were ticked, and no
 * single day of them could be deleted. Version 6 had no last day for them.
 */
function upgrade(source: Source): Source {
  const { version } = source;
  if (version === DASHBOARD_VERSION) return source;
  if (version === 2 || version === 3 || version === 4 || version === 5) {
    const events = each(source['events'], 'events', upgradeEvent);
    if (version === 5) return { ...source, events };
    return { ...source, events, weeks: each(source['weeks'], 'weeks', upgradeWeek) };
  }
  if (version === 6) {
    return { ...source, events: each(source['events'], 'events', addUntil) };
  }
  if (version !== 1) {
    throw new InvalidDashboardError(`Only versions up to ${DASHBOARD_VERSION} are supported.`);
  }
  const { theme, habits, goals } = source;
  return { ...EMPTY_DASHBOARD, theme, habits, goals };
}

function upgradeEvent(value: unknown, path: string): Source {
  return { ...object(value, path), skippedDays: [], until: null };
}

function addUntil(value: unknown, path: string): Source {
  return { ...object(value, path), until: null };
}

/** Keeps the ratings that have a close match. Mind and home have none. */
function upgradeWeek(value: unknown, path: string): Source {
  const week = object(value, path);
  const old = object(week['balance'], `${path}.balance`);
  const balance = {
    ...UNRATED,
    career: old['work'],
    health: old['health'],
    skills: old['learning'],
    social: old['people'],
    experiences: old['fun'],
    finance: old['money'],
  };
  return { ...week, balance };
}

function parseHabit(value: unknown, path: string): Habit {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    name: text(source['name'], `${path}.name`),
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
  return [...new Set(each(value, path, day))].sort();
}

function parseGoal(value: unknown, path: string): Goal {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    note: anyText(source['note'], `${path}.note`),
    picture: oneOf(GOAL_PICTURES, source['picture'], `${path}.picture`),
    due: dayOrNull(source['due'], `${path}.due`),
    steps: withIds(source['steps'], `${path}.steps`, parseStep),
  };
}

function parseStep(value: unknown, path: string): GoalStep {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    done: bool(source['done'], `${path}.done`),
  };
}

function parseTask(value: unknown, path: string): Task {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    status: oneOf(TASK_STATUSES, source['status'], `${path}.status`),
    project: anyText(source['project'], `${path}.project`),
    due: dayOrNull(source['due'], `${path}.due`),
    important: bool(source['important'], `${path}.important`),
    doneOn: dayOrNull(source['doneOn'], `${path}.doneOn`),
  };
}

function parseEvent(value: unknown, path: string): CalendarEvent {
  const source = object(value, path);
  const start = source['start'];
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    date: day(source['date'], `${path}.date`),
    start: start === null ? null : number(start, `${path}.start`, 0, MINUTES_PER_DAY - 1),
    minutes: number(source['minutes'], `${path}.minutes`, 1, MINUTES_PER_DAY),
    repeat: oneOf(REPEATS, source['repeat'], `${path}.repeat`),
    skippedDays: parseDays(source['skippedDays'], `${path}.skippedDays`),
    until: source['until'] === null ? null : day(source['until'], `${path}.until`),
  };
}

function parseDayLog(value: unknown, path: string): DayLog {
  const source = object(value, path);
  const tracker = (name: keyof typeof TRACKER_LIMITS) =>
    number(source[name], `${path}.${name}`, 0, TRACKER_LIMITS[name]);
  const priorities = each(source['priorities'], `${path}.priorities`, parsePriority);
  return {
    date: day(source['date'], `${path}.date`),
    water: tracker('water'),
    sleepHours: tracker('sleepHours'),
    moveMinutes: tracker('moveMinutes'),
    priorities:
      priorities.length === PRIORITIES
        ? priorities
        : fail(`${path}.priorities`, `a list of ${PRIORITIES}`),
  };
}

function parsePriority(value: unknown, path: string): Priority {
  const source = object(value, path);
  return {
    title: anyText(source['title'], `${path}.title`),
    done: bool(source['done'], `${path}.done`),
  };
}

function parseWeek(value: unknown, path: string): WeekPlan {
  const source = object(value, path);
  const monday = day(source['monday'], `${path}.monday`);
  const ratings = object(source['balance'], `${path}.balance`);
  const balance = Object.fromEntries(
    BALANCE_AREAS.map((area) => [area, number(ratings[area], `${path}.balance.${area}`, 0, 10)]),
  ) as Balance;
  return {
    monday: startOfWeek(monday) === monday ? monday : fail(`${path}.monday`, 'a Monday'),
    balance,
  };
}

function object(value: unknown, path: string): Source {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Source)
    : fail(path, 'an object');
}

function each<T>(value: unknown, path: string, parse: (item: unknown, path: string) => T): T[] {
  if (!Array.isArray(value)) return fail(path, 'a list');
  return value.map((item, index) => parse(item, `${path}[${index}]`));
}

function withIds<T extends { readonly id: string }>(
  value: unknown,
  path: string,
  parse: (item: unknown, path: string) => T,
): T[] {
  return unique(each(value, path, parse), (item) => item.id, path);
}

function unique<T>(items: T[], keyOf: (item: T) => string, path: string): T[] {
  return new Set(items.map(keyOf)).size === items.length
    ? items
    : fail(path, 'a list without repeated items');
}

function text(value: unknown, path: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fail(path, 'non-empty text');
}

function anyText(value: unknown, path: string): string {
  return typeof value === 'string' ? value : fail(path, 'text');
}

function bool(value: unknown, path: string): boolean {
  return typeof value === 'boolean' ? value : fail(path, 'true or false');
}

function number(value: unknown, path: string, min: number, max: number): number {
  return typeof value === 'number' && value >= min && value <= max
    ? value
    : fail(path, `a number from ${min} to ${max}`);
}

function day(value: unknown, path: string): LocalDate {
  return isLocalDate(value) ? value : fail(path, 'a YYYY-MM-DD day');
}

function dayOrNull(value: unknown, path: string): LocalDate | null {
  return value === null || value === undefined ? null : day(value, path);
}

function oneOf<T extends string>(options: readonly T[], value: unknown, path: string): T {
  return options.find((option) => option === value) ?? fail(path, `one of ${options.join(', ')}`);
}

function fail(path: string, expected: string): never {
  throw new InvalidDashboardError(`${path} should be ${expected}.`);
}
