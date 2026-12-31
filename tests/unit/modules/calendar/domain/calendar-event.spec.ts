import { anEvent, days } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import {
  changeFrom,
  endOf,
  EventDraft,
  eventsOn,
  placeEvents,
  removeFrom,
  Scope,
  weekDays,
} from '@modules/calendar/domain/calendar-event';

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

  it('should delete one day, the later ones or all of them', () => {
    const event = anEvent({ date: TODAY, repeat: 'weekly' });
    const [one] = removeFrom(event, TODAY, 'this');
    expect(one && eventsOn([one], TODAY)).toEqual([]);
    expect(one && eventsOn([one], NEXT_WEEK)).toEqual([one]);
    const [ended] = removeFrom(event, NEXT_WEEK, 'following');
    expect(ended && eventsOn([ended], TODAY)).toEqual([ended]);
    expect(ended && eventsOn([ended], NEXT_WEEK)).toEqual([]);
    expect(removeFrom(event, NEXT_WEEK, 'all')).toEqual([]);
  });

  it('should leave nothing behind when no day is left', () => {
    const event = anEvent({ date: TODAY, repeat: 'weekly' });
    expect(removeFrom(event, TODAY, 'following')).toEqual([]);
    const [first] = removeFrom(event, TODAY, 'this');
    expect(first && removeFrom(first, NEXT_WEEK, 'following')).toEqual([]);
  });

  describe('changing a weekly event', () => {
    const later = localDate('2027-01-13');
    const weekly = anEvent({ date: TODAY, repeat: 'weekly', skippedDays: [later] });
    const change = (scope: Scope, draft: Partial<EventDraft> = {}) => {
      const { title, start, minutes, repeat } = weekly;
      const moved = { title, start, minutes, repeat, date: localDate('2027-01-07'), ...draft };
      return changeFrom(weekly, NEXT_WEEK, moved, scope, 'new');
    };

    it('should move only one day', () => {
      expect(change('this')).toEqual([
        { ...weekly, skippedDays: [NEXT_WEEK, later] },
        anEvent({ id: 'new', date: localDate('2027-01-07') }),
      ]);
    });

    it('should move the later days, with the deleted ones', () => {
      const skippedDays = days('2027-01-14');
      expect(change('following')).toEqual([
        { ...weekly, until: localDate('2027-01-05') },
        { ...weekly, id: 'new', date: '2027-01-07', skippedDays },
      ]);
    });

    it('should move every day, with the deleted ones', () => {
      expect(change('all')).toEqual([
        { ...weekly, date: TOMORROW, skippedDays: days('2027-01-14') },
      ]);
    });

    it('should keep the days before when it repeats in another way', () => {
      expect(change('all', { repeat: 'never', date: NEXT_WEEK })).toEqual([
        { ...weekly, until: localDate('2027-01-05') },
        anEvent({ id: 'new', date: NEXT_WEEK }),
      ]);
    });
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
