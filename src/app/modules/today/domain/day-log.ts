import { LocalDate } from '@shared/domain/local-date';

export const PRIORITIES = 3;
export const WATER_TARGET = 8;
export const SLEEP_TARGET = 8;
export const MOVE_TARGET = 30;

export interface Priority {
  readonly title: string;
  readonly done: boolean;
}

/** What you write down about one day. Zero means nothing was logged. */
export interface DayLog {
  readonly date: LocalDate;
  readonly water: number;
  readonly sleepHours: number;
  readonly moveMinutes: number;
  readonly priorities: readonly Priority[];
}

export const TRACKER_LIMITS = { water: 20, sleepHours: 16, moveMinutes: 600 } as const;
export type Tracker = keyof typeof TRACKER_LIMITS;

export function emptyDay(date: LocalDate): DayLog {
  return {
    date,
    water: 0,
    sleepHours: 0,
    moveMinutes: 0,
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

export function addTo(log: DayLog, tracker: Tracker, amount: number): DayLog {
  const value = Math.min(TRACKER_LIMITS[tracker], Math.max(0, log[tracker] + amount));
  return { ...log, [tracker]: value };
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
