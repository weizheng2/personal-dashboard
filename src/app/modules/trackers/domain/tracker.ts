import { addDays, LocalDate, startOfWeek } from '@shared/domain/local-date';

export const STATUSES = ['focus', 'active', 'paused'] as const;
export type Status = (typeof STATUSES)[number];

export const TARGET_KINDS = ['check', 'atLeast', 'atMost'] as const;
export type TargetKind = (typeof TARGET_KINDS)[number];

/** How many hues a colour family has. */
export const TONES = 4;

/** How many columns Today has. */
export const COLUMNS = 12;
/** The furthest down a habit can be, and the tallest. */
export const MAX_ROWS = 1000;

export const MAX_AMOUNT = 100_000;
/** How many amounts a click can choose from. */
export const MAX_STEPS = 3;

export type Schedule =
  { readonly kind: 'daily' } | { readonly kind: 'weekly'; readonly timesPerWeek: number };

export type Target =
  | { readonly kind: 'check' }
  | {
      readonly kind: 'atLeast' | 'atMost';
      readonly amount: number;
      readonly unit: string;
      /** What a click can add, from little to much. */
      readonly steps: readonly number[];
    };

export interface Category {
  readonly id: string;
  readonly name: string;
}

/** What was logged on a day, once for each category. A tick is an amount of 1. */
export interface Entry {
  readonly date: LocalDate;
  readonly categoryId: string | null;
  readonly amount: number;
}

/** Columns and rows are counted from 0. The rows are low, so that a height can be chosen. */
export interface Place {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
  readonly rows: number;
}

/** Something to keep up: a yes or no, at least an amount, or at most an amount (ADR-010). */
export interface Tracker {
  readonly id: string;
  readonly name: string;
  readonly why: string;
  readonly target: Target;
  readonly schedule: Schedule;
  readonly status: Status;
  /** Its hue in the colour family, from 1. It stays the same when the habit moves. */
  readonly tone: number;
  /** Where it is on Today, or `null` until something is moved there. */
  readonly place: Place | null;
  readonly categories: readonly Category[];
  /** Oldest first. */
  readonly entries: readonly Entry[];
}

export type TrackerDetails = Omit<Tracker, 'id' | 'tone' | 'place' | 'entries'>;

export interface WeekProgress {
  readonly done: number;
  readonly target: number;
}

/** Seven times a week is the same as daily (ADR-004). */
export function scheduleOf(timesPerWeek: number): Schedule {
  if (!Number.isInteger(timesPerWeek) || timesPerWeek < 1 || timesPerWeek > 7) {
    throw new Error(`Not a valid number of times a week: ${timesPerWeek}`);
  }
  return timesPerWeek === 7 ? { kind: 'daily' } : { kind: 'weekly', timesPerWeek };
}

export function weeklyTarget(schedule: Schedule): number {
  return schedule.kind === 'daily' ? 7 : schedule.timesPerWeek;
}

/** `null` when nothing was logged, which is not the same as zero. */
export function amountOn(tracker: Tracker, day: LocalDate): number | null {
  const entries = tracker.entries.filter((entry) => entry.date === day);
  return entries.length === 0 ? null : sum(entries);
}

export function isKeptOn(tracker: Tracker, day: LocalDate): boolean {
  return reaches(tracker.target, amountOn(tracker, day));
}

/** The days that reached the target, oldest first. */
export function keptDays(tracker: Tracker): LocalDate[] {
  const byDay = new Map<LocalDate, Entry[]>();
  for (const entry of tracker.entries) {
    byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry]);
  }
  return [...byDay]
    .filter(([, entries]) => reaches(tracker.target, sum(entries)))
    .map(([day]) => day)
    .sort();
}

export function entryAmount(
  tracker: Tracker,
  day: LocalDate,
  categoryId: string | null,
): number | null {
  const entry = tracker.entries.find((e) => e.date === day && e.categoryId === categoryId);
  return entry?.amount ?? null;
}

/** `null` removes what was logged. Zero only says something when there is a limit to stay under. */
export function setAmount(
  tracker: Tracker,
  day: LocalDate,
  categoryId: string | null,
  amount: number | null,
  today: LocalDate,
): Tracker {
  if (day > today) return tracker;
  const others = tracker.entries.filter((e) => e.date !== day || e.categoryId !== categoryId);
  const isEmpty = amount === null || (amount <= 0 && tracker.target.kind !== 'atMost');
  const entries = isEmpty ? others : [...others, { date: day, categoryId, amount: tidy(amount) }];
  return { ...tracker, entries: entries.sort(byDate) };
}

export function toggleDay(tracker: Tracker, day: LocalDate, today: LocalDate): Tracker {
  return setAmount(tracker, day, null, isKeptOn(tracker, day) ? null : 1, today);
}

/**
 * Keeps the history. What was logged for a category that is gone stays without one, and ticks can't
 * become amounts or the other way round.
 */
export function changeTracker(tracker: Tracker, details: TrackerDetails): Tracker {
  const isOtherKind = (tracker.target.kind === 'check') !== (details.target.kind === 'check');
  const target = tracker.entries.length > 0 && isOtherKind ? tracker.target : details.target;
  const ids = new Set(details.categories.map((category) => category.id));
  const entries = new Map<string, Entry>();
  for (const entry of tracker.entries) {
    const categoryId =
      entry.categoryId !== null && ids.has(entry.categoryId) ? entry.categoryId : null;
    const key = `${entry.date} ${categoryId ?? ''}`;
    const amount = tidy((entries.get(key)?.amount ?? 0) + entry.amount);
    entries.set(key, { date: entry.date, categoryId, amount });
  }
  return { ...tracker, ...details, target, entries: [...entries.values()] };
}

export function weekProgress(tracker: Tracker, day: LocalDate): WeekProgress {
  const monday = startOfWeek(day);
  const nextMonday = addDays(monday, 7);
  const done = keptDays(tracker).filter((d) => d >= monday && d < nextMonday).length;
  return { done, target: weeklyTarget(tracker.schedule) };
}

/** A weekly tracker stops asking once the week has reached its target. */
export function isDueOn(tracker: Tracker, day: LocalDate): boolean {
  if (tracker.schedule.kind === 'daily' || isKeptOn(tracker, day)) return true;
  const { done, target } = weekProgress(tracker, day);
  return done < target;
}

/** Whether there is still something to do about it. Going over a limit can't be undone. */
export function isOpenOn(tracker: Tracker, day: LocalDate): boolean {
  if (!isDueOn(tracker, day) || isKeptOn(tracker, day)) return false;
  return tracker.target.kind !== 'atMost' || amountOn(tracker, day) === null;
}

/** The hue for a place in a list, from 1 and starting again after the last. */
export function toneAt(index: number): number {
  return (index % TONES) + 1;
}

/** The hue that is used least, for a new one. */
export function nextTone(trackers: readonly Tracker[]): number {
  const uses = Array.from(
    { length: TONES },
    (_, index) => trackers.filter(({ tone }) => tone === index + 1).length,
  );
  return uses.indexOf(Math.min(...uses)) + 1;
}

export function byDate(a: Entry, b: Entry): number {
  return a.date === b.date ? 0 : a.date < b.date ? -1 : 1;
}

/** Nothing logged never counts, so a forgotten day isn't a day under the limit. */
function reaches(target: Target, amount: number | null): boolean {
  if (amount === null) return false;
  if (target.kind === 'check') return true;
  return target.kind === 'atLeast' ? amount >= target.amount : amount <= target.amount;
}

function sum(entries: readonly Entry[]): number {
  return tidy(entries.reduce((total, entry) => total + entry.amount, 0));
}

/** Two decimals, so that adding 0.1 ten times is 1. */
function tidy(amount: number): number {
  return Math.min(MAX_AMOUNT, Math.max(0, Math.round(amount * 100) / 100));
}
