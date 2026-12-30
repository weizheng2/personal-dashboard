import { anEvent, days } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import {
  endOf,
  eventsOn,
  placeEvents,
  toggleEvent,
  weekDays,
} from '@modules/week/domain/calendar-event';

const TODAY = localDate('2026-12-30');
const TOMORROW = localDate('2026-12-31');
const NEXT_WEEK = localDate('2027-01-06');

describe('calendar events', () => {
  it('should repeat from the first day on', () => {
    const weekly = anEvent({ id: 'weekly', date: TODAY, repeat: 'weekly' });
    const daily = anEvent({ id: 'daily', date: TOMORROW, repeat: 'daily', start: 60 });
    const ids = (day: typeof TODAY) => eventsOn([weekly, daily], day).map((event) => event.id);
    expect(ids(TODAY)).toEqual(['weekly']);
    expect(ids(TOMORROW)).toEqual(['daily']);
    expect(ids(NEXT_WEEK)).toEqual(['daily', 'weekly']);
  });

  it('should tick only one day of a repeating event', () => {
    const event = toggleEvent(anEvent({ repeat: 'weekly' }), TODAY);
    expect(event.doneDays).toEqual([TODAY]);
    expect(toggleEvent(event, TODAY).doneDays).toEqual([]);
  });

  it('should put overlapping events side by side and reuse the full width afterwards', () => {
    const at = (id: string, start: number, minutes: number) => anEvent({ id, start, minutes });
    const placed = placeEvents([
      at('c', 660, 60),
      at('a', 540, 120),
      at('b', 600, 30),
      at('d', 630, 30),
    ]);
    expect(placed.map(({ event, lane, lanes }) => [event.id, lane, lanes])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['d', 1, 2],
      ['c', 0, 1],
    ]);
  });

  it('should end at midnight at the latest', () => {
    expect(endOf(anEvent({ start: 1410, minutes: 120 }))).toBe(1440);
  });

  it('should list a week from Monday to Sunday across the year', () => {
    expect(weekDays(TODAY)).toEqual(
      days(
        '2026-12-28',
        '2026-12-29',
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02',
        '2027-01-03',
      ),
    );
  });
});
