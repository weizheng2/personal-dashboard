import { LocalDate } from '@shared/domain/local-date';

const STEP = 15;

export type DragKind = 'create' | 'move' | 'resize';

/** A place in the timetable. */
export interface Point {
  readonly date: LocalDate;
  readonly minute: number;
}

export interface Span {
  readonly date: LocalDate;
  /** `null` for all day. */
  readonly start: number | null;
  readonly minutes: number;
}

/** The first and last minute the timetable shows. */
export interface Limits {
  readonly first: number;
  readonly last: number;
}

/** What a span becomes when it is dragged from one point to another, in steps of 15 minutes. */
export function dragSpan(
  kind: DragKind,
  span: Span,
  from: Point,
  to: Point,
  { first, last }: Limits,
): Span {
  if (kind === 'create') {
    const low = Math.floor(Math.min(from.minute, to.minute) / STEP) * STEP;
    const high = Math.ceil(Math.max(from.minute, to.minute) / STEP) * STEP;
    const start = clamp(low, first, last - STEP);
    return { date: from.date, start, minutes: clamp(high, start + STEP, last) - start };
  }
  if (span.start === null) return { ...span, date: to.date };
  // Steps count from the original time, so an event at 9:10 keeps its odd minutes.
  const moved = Math.round((to.minute - from.minute) / STEP) * STEP;
  if (kind === 'resize') {
    return { ...span, minutes: clamp(span.minutes + moved, STEP, last - span.start) };
  }
  // An event from before the timetable keeps its time when it only changes day.
  const earliest = Math.min(first, span.start);
  return {
    ...span,
    date: to.date,
    start: clamp(span.start + moved, earliest, last - span.minutes),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
