import { addDays, daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';

export const REPEATS = ['never', 'daily', 'weekly'] as const;
export type Repeat = (typeof REPEATS)[number];

export const MINUTES_PER_DAY = 1440;

export interface CalendarEvent {
  readonly id: string;
  readonly title: string;
  /** The first day it happens. */
  readonly date: LocalDate;
  /** Minutes after midnight, or `null` for an all-day event. */
  readonly start: number | null;
  readonly minutes: number;
  readonly repeat: Repeat;
  /** Days of a repeating event that were deleted. */
  readonly skippedDays: readonly LocalDate[];
  /** The last day a repeating event can happen, or `null` when it goes on. */
  readonly until: LocalDate | null;
}

export type EventDraft = Pick<CalendarEvent, 'title' | 'date' | 'start' | 'minutes' | 'repeat'>;

/** Which days of a repeating event a change is for. */
export type Scope = 'this' | 'following' | 'all';

export interface PlacedEvent {
  readonly event: CalendarEvent;
  readonly lane: number;
  /** How many events share the width at that time. */
  readonly lanes: number;
}

export function occursOn(event: CalendarEvent, day: LocalDate): boolean {
  if (day < event.date || event.skippedDays.includes(day)) return false;
  if (event.until !== null && day > event.until) return false;
  if (event.repeat === 'daily') return true;
  return event.repeat === 'weekly' ? daysBetween(event.date, day) % 7 === 0 : day === event.date;
}

/** All-day events first, then by time. */
export function eventsOn(events: readonly CalendarEvent[], day: LocalDate): CalendarEvent[] {
  return events
    .filter((event) => occursOn(event, day))
    .sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
}

/** Monday to Sunday of the week that contains the day. */
export function weekDays(day: LocalDate): LocalDate[] {
  return Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(day), index));
}

export function endOf(event: Pick<CalendarEvent, 'start' | 'minutes'>): number {
  return Math.min(MINUTES_PER_DAY, (event.start ?? 0) + event.minutes);
}

/** What is left of an event when it is deleted from one of its days. */
export function removeFrom(event: CalendarEvent, day: LocalDate, scope: Scope): CalendarEvent[] {
  if (event.repeat === 'never' || scope === 'all') return [];
  const rest =
    scope === 'this'
      ? { ...event, skippedDays: [...new Set([...event.skippedDays, day])].sort() }
      : { ...event, until: addDays(day, -1) };
  return hasDays(rest) ? [rest] : [];
}

/**
 * Changes an event that was opened on one of its days. The changed event comes last. Another
 * repetition only applies from that day on, so the days before it stay as they were.
 */
export function changeFrom(
  event: CalendarEvent,
  day: LocalDate,
  draft: EventDraft,
  scope: Scope,
  newId: string,
): CalendarEvent[] {
  if (event.repeat === 'never') return [{ ...event, ...draft }];
  const isNewRepeat = draft.repeat !== event.repeat;
  const rest =
    scope === 'all' && !isNewRepeat
      ? []
      : removeFrom(event, day, isNewRepeat ? 'following' : scope);
  const id = rest.length > 0 ? newId : event.id;
  if (isNewRepeat) return [...rest, { ...draft, id, skippedDays: [], until: null }];
  if (scope === 'this') {
    return [...rest, { ...draft, id, repeat: 'never', skippedDays: [], until: null }];
  }
  const first = scope === 'all' ? event.date : day;
  const move = (date: LocalDate) => addDays(date, daysBetween(day, draft.date));
  const changed = {
    ...draft,
    id,
    date: move(first),
    skippedDays: event.skippedDays.filter((skipped) => skipped >= first).map(move),
    until: event.until && move(event.until),
  };
  return [...rest, changed];
}

function hasDays(event: CalendarEvent): boolean {
  if (event.until === null) return true;
  for (let day = event.date; day <= event.until; day = addDays(day, 1)) {
    if (occursOn(event, day)) return true;
  }
  return false;
}

/** Puts timed events that overlap side by side. */
export function placeEvents(events: readonly CalendarEvent[]): PlacedEvent[] {
  const timed = events
    .filter((event) => event.start !== null)
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  const placed: PlacedEvent[] = [];
  let group: { event: CalendarEvent; lane: number }[] = [];
  let laneEnds: number[] = [];
  const closeGroup = () => {
    placed.push(...group.map((item) => ({ ...item, lanes: laneEnds.length })));
    group = [];
    laneEnds = [];
  };
  for (const event of timed) {
    const start = event.start ?? 0;
    if (laneEnds.every((end) => end <= start)) closeGroup();
    const free = laneEnds.findIndex((end) => end <= start);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = endOf(event);
    group.push({ event, lane });
  }
  closeGroup();
  return placed;
}
