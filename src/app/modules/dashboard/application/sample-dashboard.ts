import { Dashboard } from '../domain/dashboard';
import { parseDashboard } from '../domain/dashboard.parser';
import { addDays, daysBetween, LocalDate, localDate, startOfWeek } from '@shared/domain/local-date';

/** The last day in the file. */
const LAST_DAY = localDate('2027-01-02');

/** Example data that ends today. Personal data belongs in a backup file, not here. */
export async function sampleDashboard(today: LocalDate): Promise<Dashboard> {
  // Only loaded when asked for, because it is as big as the rest of the app.
  const file = await import('./sample-dashboard.json');
  const sample = parseDashboard(file.default);
  const shift = daysBetween(LAST_DAY, today);
  const moved = (day: LocalDate) => addDays(day, shift);
  return {
    ...sample,
    trackers: sample.trackers.map((tracker) => ({
      ...tracker,
      entries: tracker.entries.map((entry) => ({ ...entry, date: moved(entry.date) })),
    })),
    goals: sample.goals.map((goal) => ({
      ...goal,
      due: goal.due && moved(goal.due),
      measure:
        goal.measure.kind === 'habits'
          ? { ...goal.measure, from: moved(goal.measure.from) }
          : goal.measure,
    })),
    todos: sample.todos.map((todo) => ({ ...todo, doneOn: todo.doneOn && moved(todo.doneOn) })),
    days: sample.days.map((day) => ({ ...day, date: moved(day.date) })),
    weeks: sample.weeks.map((week) => ({ ...week, monday: startOfWeek(moved(week.monday)) })),
    backedUpOn: null,
  };
}
