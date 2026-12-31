import { LocalDate } from '@shared/domain/local-date';

export const PRIORITIES = 3;

export interface Priority {
  readonly title: string;
  readonly done: boolean;
}

/** What you write down about one day. */
export interface DayLog {
  readonly date: LocalDate;
  readonly priorities: readonly Priority[];
}

export function emptyDay(date: LocalDate): DayLog {
  return {
    date,
    priorities: Array.from({ length: PRIORITIES }, () => ({ title: '', done: false })),
  };
}

export function logOn(logs: readonly DayLog[], day: LocalDate): DayLog {
  return logs.find((log) => log.date === day) ?? emptyDay(day);
}

export function changeLog(
  logs: readonly DayLog[],
  day: LocalDate,
  change: (log: DayLog) => DayLog,
): DayLog[] {
  return [...logs.filter((log) => log.date !== day), change(logOn(logs, day))].sort((a, b) =>
    a.date < b.date ? -1 : 1,
  );
}

/** A priority without words can't be done. */
export function changePriority(log: DayLog, index: number, change: Partial<Priority>): DayLog {
  return {
    ...log,
    priorities: log.priorities.map((priority, position) => {
      if (position !== index) return priority;
      const next = { ...priority, ...change };
      return { title: next.title, done: next.done && next.title.trim() !== '' };
    }),
  };
}
