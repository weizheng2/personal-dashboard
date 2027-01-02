import { addDays, daysBetween, LocalDate } from '@shared/domain/local-date';
import { shiftPeriod, startOf } from '@shared/domain/period';

/** In months. */
const LENGTHS = { month: 1, quarter: 3, year: 12 } as const;
export const STATS_KINDS = ['month', 'quarter', 'year'] as const;
/** Of the calendar, so a quarter starts in January, April, July or October. */
export type StatsKind = (typeof STATS_KINDS)[number];

/** Both days are included. */
export interface Span {
  readonly first: LocalDate;
  readonly last: LocalDate;
}

export interface StatsPeriod extends Span {
  readonly kind: StatsKind;
  /** The one before, and only as many days of it when this one isn't over. */
  readonly previous: Span;
  readonly isPartial: boolean;
}

/** How many periods before the latest one a day is in. */
export function periodsBack(kind: StatsKind, day: LocalDate, today: LocalDate): number {
  const indexOf = (date: LocalDate) =>
    Math.floor((Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1) / LENGTHS[kind]);
  return Math.max(0, indexOf(addDays(today, -1)) - indexOf(day));
}

/** The latest one holds yesterday, because today isn't over. `back` counts how many before it. */
export function statsPeriod(kind: StatsKind, back: number, today: LocalDate): StatsPeriod {
  const yesterday = addDays(today, -1);
  const length = LENGTHS[kind];
  const year = startOf('year', yesterday);
  const month = Number(yesterday.slice(5, 7)) - 1;
  const latest = shiftPeriod('month', year, month - (month % length));
  const spanAt = (steps: number): Span => ({
    first: shiftPeriod('month', latest, -length * steps),
    last: addDays(shiftPeriod('month', latest, -length * (steps - 1)), -1),
  });
  const [span, previous] = [spanAt(back), spanAt(back + 1)];
  if (span.last <= yesterday) return { kind, ...span, previous, isPartial: false };
  const sameDay = addDays(previous.first, daysBetween(span.first, yesterday));
  return {
    kind,
    first: span.first,
    last: yesterday,
    previous: { ...previous, last: sameDay < previous.last ? sameDay : previous.last },
    isPartial: true,
  };
}

export function datesIn({ first, last }: Span): LocalDate[] {
  return Array.from({ length: daysBetween(first, last) + 1 }, (_, index) => addDays(first, index));
}
