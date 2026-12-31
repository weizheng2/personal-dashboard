import { DragKind, dragSpan } from '@modules/calendar/domain/drag';
import { localDate } from '@shared/domain/local-date';

const [wednesday, friday] = [localDate('2026-12-30'), localDate('2027-01-01')];
const LIMITS = { first: 7 * 60, last: 22 * 60 };

describe('dragging', () => {
  const span = { date: wednesday, start: 550, minutes: 60 };
  const drag = (kind: DragKind, from: number, to: number) =>
    dragSpan(kind, span, { date: wednesday, minute: from }, { date: friday, minute: to }, LIMITS);

  it('should cover the quarters between both points, in either direction', () => {
    const covered = { date: wednesday, start: 600, minutes: 75 };
    expect(drag('create', 604, 670)).toEqual(covered);
    expect(drag('create', 670, 604)).toEqual(covered);
  });

  it('should move in quarters and stay in the timetable', () => {
    expect(drag('move', 560, 592)).toEqual({ date: friday, start: 580, minutes: 60 });
    expect(drag('move', 560, 5000)).toMatchObject({ start: 21 * 60 });
    expect(drag('move', 560, -5000)).toMatchObject({ start: 7 * 60 });
  });

  it('should keep at least a quarter of an hour', () => {
    expect(drag('resize', 610, 640)).toEqual({ ...span, minutes: 90 });
    expect(drag('resize', 610, 100)).toEqual({ ...span, minutes: 15 });
  });
});
