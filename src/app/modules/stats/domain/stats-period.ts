import { addDays, daysBetween, localDate, LocalDate } from '@shared/domain/local-date';

export const STATS_KINDS = ['weeks', 'months', 'year'] as const;
/** Four weeks, three months (13 weeks) or a calendar year. */
export type StatsKind = (typeof STATS_KINDS)[number];

/** Whole weeks, so that every weekday is there as often. */
const LENGTHS = { weeks: 28, months: 91 } as const;

/** Both days are included. */
export interface Span {
  readonly first: LocalDate;
  readonly last: LocalDate;
}

export interface StatsPeriod extends Span {
  readonly kind: StatsKind;
  /** As many days before, to compare with. */
  readonly previous: Span;
  /** A year that isn't over yet. */
  readonly isPartial: boolean;
}

/** The latest one ends yesterday, because today isn't over. `back` counts how many before it. */
export function statsPeriod(kind: StatsKind, back: number, today: LocalDate): StatsPeriod {
  const yesterday = addDays(today, -1);
  if (kind === 'year') {
    const year = Number(yesterday.slice(0, 4)) - back;
    const { first, last: end } = yearOf(year);
    const isPartial = yesterday < end;
    const before = yearOf(year - 1);
    const last = isPartial ? yesterday : end;
    return {
      kind,
      first,
      last,
      isPartial,
      previous: isPartial
        ? { first: before.first, last: addDays(before.first, daysBetween(first, last)) }
        : before,
    };
  }
  const length = LENGTHS[kind];
  const spanAt = (steps: number): Span => ({
    first: addDays(yesterday, 1 - length * (steps + 1)),
    last: addDays(yesterday, -length * steps),
  });
  return { kind, ...spanAt(back), previous: spanAt(back + 1), isPartial: false };
}

export function datesIn({ first, last }: Span): LocalDate[] {
  return Array.from({ length: daysBetween(first, last) + 1 }, (_, index) => addDays(first, index));
}

function yearOf(year: number): Span {
  return { first: localDate(`${year}-01-01`), last: localDate(`${year}-12-31`) };
}
