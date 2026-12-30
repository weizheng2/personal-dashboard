import { LocalDate } from '@shared/domain/local-date';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface Task {
  readonly id: string;
  readonly title: string;
  readonly status: TaskStatus;
  /** Empty when the task belongs to no project. */
  readonly project: string;
  readonly due: LocalDate | null;
  readonly important: boolean;
  readonly doneOn: LocalDate | null;
}

export interface ProjectProgress {
  readonly name: string;
  readonly done: number;
  readonly total: number;
}

export function moveTask(task: Task, status: TaskStatus, today: LocalDate): Task {
  if (task.status === status) return task;
  return { ...task, status, doneOn: status === 'done' ? today : null };
}

export function isLate(task: Task, today: LocalDate): boolean {
  return task.status !== 'done' && task.due !== null && task.due < today;
}

/** What is due today or late, plus what was due and got done today. */
export function tasksForToday(tasks: readonly Task[], today: LocalDate): Task[] {
  return sortTasks(
    tasks.filter(
      (task) =>
        task.due !== null && task.due <= today && (task.status !== 'done' || task.doneOn === today),
    ),
  );
}

/** Important first, then the nearest date. Tasks without a date go last. */
export function sortTasks(tasks: readonly Task[]): Task[] {
  const dateOf = (task: Task) => task.due ?? '9999';
  return [...tasks].sort(
    (a, b) =>
      Number(b.important) - Number(a.important) ||
      (dateOf(a) < dateOf(b) ? -1 : dateOf(a) > dateOf(b) ? 1 : 0),
  );
}

export function projectsOf(tasks: readonly Task[]): ProjectProgress[] {
  const names = [...new Set(tasks.map((task) => task.project))].filter(Boolean).sort();
  return names.map((name) => {
    const own = tasks.filter((task) => task.project === name);
    return { name, done: own.filter((task) => task.status === 'done').length, total: own.length };
  });
}
