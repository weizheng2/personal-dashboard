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
    expect(arrange(habits)).toEqual(usual);
  });

  it('should give a new habit the first free place', () => {
    const placed = { isLarge: true, place: place(0, 0, 8) };
    expect(arrange([small, placed, large])).toEqual([
      place(8, 0, 4, 5),
      place(0, 0, 8),
      place(8, 5),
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
    const wider = resize(usual, habits, 0, { columns: 5, rows: 10 });
    expect(wider.slice(0, 2)).toEqual([place(0, 0, 5), place(5, 0, 3)]);
    const widest = resize(usual, habits, 0, { columns: 6, rows: 10 });
    expect(widest.slice(0, 2)).toEqual([place(0, 0, 6), place(4, 10)]);
  });

  it('should change the height of only one, and not below the smallest', () => {
    const taller = resize(usual, habits, 2, { columns: 4, rows: 8 });
    expect(taller).toEqual([...usual.slice(0, 2), place(8, 0, 4, 8), place(8, 8, 4, 5)]);
    expect(resize(taller, habits, 2, { columns: 4, rows: 5 })).toEqual(usual);
    const smallest = resize(usual, habits, 2, { columns: 0, rows: 0 });
    expect(smallest[2]).toEqual(place(8, 0, 2, 5));
  });
});
