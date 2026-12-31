import { LocalDate } from '@shared/domain/local-date';

export const MIN_SCORE = 1;
export const MAX_SCORE = 10;
export const MAX_RECAP = 1000;

/** What you write down about one day. */
export interface DayLog {
  readonly date: LocalDate;
  /** How the day felt, from 1 to 10 with one decimal. */
  readonly score: number | null;
  readonly recap: string;
}

/** The nearest score there is. */
export function toScore(value: number): number {
  return Math.min(MAX_SCORE, Math.max(MIN_SCORE, Math.round(value * 10) / 10));
}

export function emptyDay(date: LocalDate): DayLog {
  return { date, score: null, recap: '' };
}

export function logOn(logs: readonly DayLog[], day: LocalDate): DayLog {
  return logs.find((log) => log.date === day) ?? emptyDay(day);
}

export function changeLog(
  logs: readonly DayLog[],
  day: LocalDate,
  change: Partial<Omit<DayLog, 'date'>>,
): DayLog[] {
  return [...logs.filter((log) => log.date !== day), { ...logOn(logs, day), ...change }].sort(
    (a, b) => (a.date < b.date ? -1 : 1),
  );
}
