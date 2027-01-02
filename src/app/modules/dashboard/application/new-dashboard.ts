import { Dashboard, EMPTY_DASHBOARD } from '../domain/dashboard';
import { scheduleOf, toneAt, Tracker } from '@modules/trackers/domain/tracker';

/** For a first visit: nothing logged, and one habit of each sort to start from. */
export const NEW_DASHBOARD: Dashboard = {
  ...EMPTY_DASHBOARD,
  trackers: [
    habit(0, { id: 'exercise', name: 'Exercise', target: { kind: 'check' } }),
    habit(1, {
      id: 'read',
      name: 'Read',
      target: { kind: 'atLeast', amount: 10, unit: 'pages', steps: [5] },
    }),
  ],
};

function habit(index: number, details: Pick<Tracker, 'id' | 'name' | 'target'>): Tracker {
  return {
    ...details,
    schedule: scheduleOf(7),
    status: 'active',
    tone: toneAt(index),
    place: null,
    phonePlace: null,
    entries: [],
  };
}
