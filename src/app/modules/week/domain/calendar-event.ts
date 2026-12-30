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
  readonly doneDays: readonly LocalDate[];
}

export interface PlacedEvent {
  readonly event: CalendarEvent;
  readonly lane: number;
  /** How many events share the width at that time. */
  readonly lanes: number;
}

export function occursOn(event: CalendarEvent, day: LocalDate): boolean {
  if (day < event.date) return false;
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

export function endOf(event: CalendarEvent): number {
  return Math.min(MINUTES_PER_DAY, (event.start ?? 0) + event.minutes);
}

export function toggleEvent(event: CalendarEvent, day: LocalDate): CalendarEvent {
  const doneDays = event.doneDays.includes(day)
    ? event.doneDays.filter((done) => done !== day)
    : [...event.doneDays, day].sort();
  return { ...event, doneDays };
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
