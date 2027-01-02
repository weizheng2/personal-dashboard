import { arrange, move, nudge, resize } from '@modules/today/domain/habit-layout';
import { Place } from '@modules/trackers/domain/tracker';

const place = (column: number, row: number, columns = 4, rows = 10): Place => ({
  column,
  row,
  columns,
  rows,
});
const large = { isLarge: true, place: null };
const small = { isLarge: false, place: null };
const habits = [large, large, small, small];
const usual = [place(0, 0), place(4, 0), place(8, 0, 4, 5), place(8, 5, 4, 5)];

describe('arrange', () => {
  it('should put two small habits beside the large ones', () => {
    expect(arrange(habits)).toEqual([
      place(0, 0, 4, 8),
      place(4, 0, 4, 8),
      place(8, 0, 4, 4),
      place(8, 4, 4, 4),
    ]);
  });

  it('should share the whole width between one or two habits', () => {
    expect(arrange([small])).toEqual([place(0, 0, 12, 4)]);
    expect(arrange([large, small])).toEqual([place(0, 0, 6, 8), place(6, 0, 6, 4)]);
  });

  it('should give a new habit the first free place', () => {
    const placed = { isLarge: true, place: place(0, 0, 8) };
    expect(arrange([small, placed, large])).toEqual([
      place(8, 0, 4, 4),
      place(0, 0, 8),
      place(8, 4, 4, 8),
    ]);
  });

  it('should leave no empty rows or overlaps in places that were stored', () => {
    const stored = [place(0, 30), place(2, 3), place(11, 7)].map((p) => ({ ...large, place: p }));
    expect(arrange(stored)).toEqual([place(0, 14), place(2, 0), place(8, 4)]);
  });
});

describe('move', () => {
  it('should start a new row below the others and stay there', () => {
    expect(move(usual, 1, { column: 4, row: 25 })[1]).toEqual(place(4, 10));
    const wide = [place(0, 0, 12), place(0, 10, 12)];
    expect(move(wide, 0, { column: 0, row: 6 })).toEqual([place(0, 10, 12), place(0, 0, 12)]);
  });

  it('should close the gap that it leaves', () => {
    expect(move(usual, 2, { column: 0, row: 10 })).toEqual([
      place(0, 0),
      place(4, 0),
      place(0, 10, 4, 5),
      place(8, 0, 4, 5),
    ]);
  });

  it('should push down what is in the way', () => {
    expect(move(usual, 3, { column: 0, row: 0 })).toEqual([
      place(0, 5),
      place(4, 0),
      place(8, 0, 4, 5),
      place(0, 0, 4, 5),
    ]);
  });

  it('should trade places with one on the same row', () => {
    const [first, second] = move(usual, 0, { column: 3, row: 0 }, { column: 5, row: 2 });
    expect([first, second]).toEqual([place(4, 0), place(0, 0)]);
  });
});

describe('nudge', () => {
  it('should go to the next arrangement with the arrow keys', () => {
    expect(nudge(usual, 0, { column: 1, row: 0 }).slice(0, 2)).toEqual([place(4, 0), place(0, 0)]);
    const up = nudge(usual, 3, { column: 0, row: -1 });
    expect(up.slice(2)).toEqual([place(8, 5, 4, 5), place(8, 0, 4, 5)]);
    expect(nudge(usual, 2, { column: 0, row: 1 })).toEqual(up);
    expect(nudge(usual, 2, { column: 0, row: -1 })).toEqual(usual);
  });
});

describe('resize', () => {
  it('should make what is beside it narrower, until that gets too narrow', () => {
    const wider = resize(usual, habits, 0, { right: 5 });
    expect(wider.slice(0, 2)).toEqual([place(0, 0, 5), place(5, 0, 3)]);
    const widest = resize(usual, habits, 0, { right: 6 });
    expect(widest.slice(0, 2)).toEqual([place(0, 0, 6), place(4, 10)]);
  });

  it('should do the same on the left', () => {
    const wider = resize(usual, habits, 1, { left: 3 });
    expect(wider.slice(0, 2)).toEqual([place(0, 0, 3), place(3, 0, 5)]);
    const narrower = resize(usual, habits, 1, { left: 5 });
    expect(narrower.slice(0, 2)).toEqual([place(0, 0, 5), place(5, 0, 3)]);
  });

  it('should move what is below the lower edge along, and not get too low', () => {
    const taller = resize(usual, habits, 2, { bottom: 8 });
    expect(taller).toEqual([...usual.slice(0, 2), place(8, 0, 4, 8), place(8, 8, 4, 5)]);
    expect(resize(taller, habits, 2, { bottom: 5 })).toEqual(usual);
    expect(resize(usual, habits, 2, { right: 0, bottom: 0 })[2]).toEqual(place(8, 0, 2, 4));
    const measured = habits.map((habit) => ({ ...habit, minRows: 5 }));
    expect(resize(usual, measured, 2, { bottom: 0 })[2]).toEqual(place(8, 0, 4, 5));
  });

  it('should move the border with what is above, as far as that one can go', () => {
    const lower = resize(resize(usual, habits, 3, { bottom: 15 }), habits, 3, { top: 7 });
    expect(lower.slice(2)).toEqual([place(8, 0, 4, 7), place(8, 7, 4, 8)]);
    const higher = resize(lower, habits, 3, { top: 0 });
    expect(higher.slice(2)).toEqual([place(8, 0, 4, 4), place(8, 4, 4, 11)]);
  });

  it('should not let another one grow over a third', () => {
    const places = [place(0, 0, 8, 10), place(8, 0, 4, 5), place(8, 5, 4, 10)];
    const three = [large, small, small];
    const narrower = resize(places, three, 2, { left: 10 });
    expect(narrower).toEqual([place(0, 0, 8, 10), place(8, 0, 4, 5), place(10, 5, 2, 10)]);
  });

  it('should change two sides from a corner', () => {
    const [, , , last] = resize(usual, habits, 3, { left: 9, bottom: 12 });
    expect(last).toEqual(place(9, 5, 3, 7));
  });
});
