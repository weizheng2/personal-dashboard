import { ACCENTS, Dashboard, DASHBOARD_VERSION, THEMES } from './dashboard';
import { DayLog, MAX_SCORE, MIN_SCORE } from '@modules/today/domain/day-log';
import { Goal, GoalStep, Measure, MEASURES } from '@modules/goals/domain/goal';
import { isLocalDate, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { Balance, BALANCE_AREAS, WeekPlan } from '@modules/progress/domain/week-plan';
import { Todo } from '@modules/todos/domain/todo';
import {
  byDate,
  Category,
  Entry,
  COLUMNS,
  MAX_AMOUNT,
  MAX_ROWS,
  MAX_STEPS,
  Place,
  Schedule,
  scheduleOf,
  STATUSES,
  Target,
  TARGET_KINDS,
  toneAt,
  TONES,
  Tracker,
} from '@modules/trackers/domain/tracker';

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
    trackers: withIds(source['trackers'], 'trackers', parseTracker),
    goals: withIds(source['goals'], 'goals', parseGoal),
    goalInFocus: source['goalInFocus'] === null ? null : text(source['goalInFocus'], 'goalInFocus'),
    todos: withIds(source['todos'], 'todos', parseTodo),
    days: unique(each(source['days'], 'days', parseDayLog), (log) => log.date, 'days'),
    weeks: unique(each(source['weeks'], 'weeks', parseWeek), (week) => week.monday, 'weeks'),
  };
}

/**
 * Brings older data to the current shape (ADR-006). Data from before version 9 was only ever used in
 * development, so there is nothing to upgrade.
 */
function upgrade(source: Source): Source {
  // Its days only held priorities, which are gone (ADR-011).
  if (source['version'] === 9) return upgrade({ ...source, version: 10, days: [] });
  // Steps became one of the ways to measure a goal (ADR-012).
  if (source['version'] === 10) {
    const goals = each(source['goals'], 'goals', (value, path) => {
      const { steps, ...goal } = object(value, path);
      return { ...goal, measure: { kind: 'steps', steps } };
    });
    return upgrade({ ...source, version: 11, goals });
  }
  // The calendar is gone (ADR-013), and unknown properties are left out.
  if (source['version'] === 11) return upgrade({ ...source, version: 12 });
  // Goals lost their picture.
  if (source['version'] === 12) return upgrade({ ...source, version: 13 });
  // Each habit got a hue of its own, and Today no longer puts the ones in focus first by itself.
  if (source['version'] === 13) {
    const trackers = each(source['trackers'], 'trackers', object).map((tracker, index) => {
      return { ...tracker, tone: toneAt(index) };
    });
    const isInFocus = ({ status }: Source) => status === 'focus';
    const sorted = [...trackers.filter(isInFocus), ...trackers.filter((t) => !isInFocus(t))];
    return upgrade({ ...source, version: 14, trackers: sorted });
  }
  // Each habit can have a place on Today (ADR-016), and the lilac colours are gone.
  if (source['version'] === 14) {
    const trackers = each(source['trackers'], 'trackers', (value, path): Source => {
      return { ...object(value, path), place: null };
    });
    const accent = source['accent'] === 'lilac' ? 'aurora' : source['accent'];
    return upgrade({ ...source, version: 15, accent, trackers });
  }
  // A click can add more than one amount, goals have whys, and there is a to-do list (ADR-018).
  if (source['version'] === 15) {
    const trackers = each(source['trackers'], 'trackers', (value, path): Source => {
      const tracker = object(value, path);
      const { step, ...target } = object(tracker['target'], `${path}.target`);
      if (target['kind'] === 'check') return tracker;
      const isInFocus = tracker['status'] === 'focus';
      return { ...tracker, target: { ...target, steps: stepsFrom(step, target, isInFocus) } };
    });
    const goals = each(source['goals'], 'goals', (value, path): Source => {
      return { ...object(value, path), whys: [] };
    });
    return upgrade({ ...source, version: 16, trackers, goals, todos: [] });
  }
  // Habits no longer have a why.
  if (source['version'] === 16) return upgrade({ ...source, version: 17 });
  // Today shows one goal, which can be chosen.
  if (source['version'] === 17) return upgrade({ ...source, version: 18, goalInFocus: null });
  // A phone has its own layout (ADR-020). Version 19 was a first try with only an order.
  if (source['version'] === 18 || source['version'] === 19) {
    const trackers = each(source['trackers'], 'trackers', (value, path): Source => {
      return { ...object(value, path), phonePlace: null };
    });
    return upgrade({ ...source, version: 20, trackers });
  }
  if (source['version'] === DASHBOARD_VERSION) return source;
  throw new InvalidDashboardError(`Only versions 9 to ${DASHBOARD_VERSION} are supported.`);
}

/** The amounts that Today offered by itself: a few for minutes, and the whole amount in focus. */
function stepsFrom(step: unknown, { kind, unit, amount }: Source, isInFocus: boolean): unknown[] {
  if (typeof step !== 'number' || typeof amount !== 'number') return [step];
  if (unit === 'min') return [5, 10, 30];
  return isInFocus && kind === 'atLeast' && amount > step ? [step, amount] : [step];
}

function parseTracker(value: unknown, path: string): Tracker {
  const source = object(value, path);
  const categories = withIds(source['categories'], `${path}.categories`, parseCategory);
  const ids = categories.map((category) => category.id);
  const entries = each(source['entries'], `${path}.entries`, (item, itemPath): Entry => {
    const entry = object(item, itemPath);
    return {
      date: day(entry['date'], `${itemPath}.date`),
      categoryId:
        entry['categoryId'] === null
          ? null
          : oneOf(ids, entry['categoryId'], `${itemPath}.categoryId`),
      amount: number(entry['amount'], `${itemPath}.amount`, 0, MAX_AMOUNT),
    };
  });
  const keyOf = (entry: Entry) => `${entry.date} ${entry.categoryId ?? ''}`;
  return {
    id: text(source['id'], `${path}.id`),
    name: text(source['name'], `${path}.name`),
    target: parseTarget(source['target'], `${path}.target`),
    schedule: parseSchedule(source['schedule'], `${path}.schedule`),
    status: oneOf(STATUSES, source['status'], `${path}.status`),
    tone: number(source['tone'], `${path}.tone`, 1, TONES),
    place: source['place'] === null ? null : parsePlace(source['place'], `${path}.place`),
    phonePlace:
      source['phonePlace'] === null ? null : parsePlace(source['phonePlace'], `${path}.phonePlace`),
    categories,
    entries: unique(entries, keyOf, `${path}.entries`).sort(byDate),
  };
}

function parsePlace(value: unknown, path: string): Place {
  const source = object(value, path);
  const whole = (key: keyof Place, min: number, max: number) => {
    const found = number(source[key], `${path}.${key}`, min, max);
    return Number.isInteger(found) ? found : fail(`${path}.${key}`, 'a whole number');
  };
  return {
    column: whole('column', 0, COLUMNS - 1),
    row: whole('row', 0, MAX_ROWS),
    columns: whole('columns', 1, COLUMNS),
    rows: whole('rows', 1, MAX_ROWS),
  };
}

function parseCategory(value: unknown, path: string): Category {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    name: text(source['name'], `${path}.name`),
  };
}

function parseTarget(value: unknown, path: string): Target {
  const source = object(value, path);
  const kind = oneOf(TARGET_KINDS, source['kind'], `${path}.kind`);
  if (kind === 'check') return { kind };
  const steps = each(source['steps'], `${path}.steps`, (value, stepPath) => {
    const step = number(value, stepPath, 0, MAX_AMOUNT);
    return step > 0 ? step : fail(stepPath, 'more than zero');
  });
  return {
    kind,
    amount: number(source['amount'], `${path}.amount`, 0, MAX_AMOUNT),
    unit: text(source['unit'], `${path}.unit`),
    steps:
      steps.length > 0 && steps.length <= MAX_STEPS
        ? steps
        : fail(`${path}.steps`, `from 1 to ${MAX_STEPS} amounts`),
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

function parseGoal(value: unknown, path: string): Goal {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    title: text(source['title'], `${path}.title`),
    note: anyText(source['note'], `${path}.note`),
    whys: each(source['whys'], `${path}.whys`, text),
    due: dayOrNull(source['due'], `${path}.due`),
    measure: parseMeasure(source['measure'], `${path}.measure`),
  };
}

function parseTodo(value: unknown, path: string): Todo {
  const source = object(value, path);
  return {
    id: text(source['id'], `${path}.id`),
    text: text(source['text'], `${path}.text`),
    doneOn: dayOrNull(source['doneOn'], `${path}.doneOn`),
  };
}

function parseMeasure(value: unknown, path: string): Measure {
  const source = object(value, path);
  const kind = oneOf(MEASURES, source['kind'], `${path}.kind`);
  if (kind === 'steps') {
    return { kind, steps: withIds(source['steps'], `${path}.steps`, parseStep) };
  }
  if (kind === 'once') return { kind, done: bool(source['done'], `${path}.done`) };
  return {
    kind,
    trackerIds: unique(
      each(source['trackerIds'], `${path}.trackerIds`, text),
      (id) => id,
      `${path}.trackerIds`,
    ),
    amount: number(source['amount'], `${path}.amount`, 0, MAX_AMOUNT),
    from: day(source['from'], `${path}.from`),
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

function parseDayLog(value: unknown, path: string): DayLog {
  const source = object(value, path);
  const score = source['score'];
  return {
    date: day(source['date'], `${path}.date`),
    score: score === null ? null : number(score, `${path}.score`, MIN_SCORE, MAX_SCORE),
    recap: anyText(source['recap'], `${path}.recap`),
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
