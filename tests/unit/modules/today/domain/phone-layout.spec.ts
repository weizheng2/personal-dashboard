import {
  arrangeOnPhone,
  moveOnPhone,
  nudgeOnPhone,
  resizeOnPhone,
} from '@modules/today/domain/phone-layout';
import { Place } from '@modules/trackers/domain/tracker';

const place = (column: number, row: number, columns = 6, rows = 5): Place => ({
  column,
  row,
  columns,
  rows,
});
const small = (minRows: number, at: Place | null = null) => ({
  isLarge: false,
  place: at,
  minRows,
});

describe('arrangeOnPhone', () => {
  it('should put a small one below a low one, and not below the tall one beside it', () => {
    expect(arrangeOnPhone([small(5), small(9), small(5)])).toEqual([
      place(0, 0),
      place(6, 0, 6, 9),
      place(0, 5),
    ]);
  });

  it('should give a large one the whole row', () => {
    const large = { isLarge: true, place: null, minRows: 8 };
    expect(arrangeOnPhone([large, small(5)])).toEqual([place(0, 0, 12, 8), place(0, 8)]);
  });

  it('should keep a chosen height, grow with the content and leave no gaps', () => {
    const stored = [small(5, place(0, 0, 6, 1)), small(5, place(0, 1, 6, 9)), small(5)];
    expect(arrangeOnPhone(stored)).toEqual([place(0, 0), place(0, 5, 6, 9), place(6, 0)]);
  });
});

describe('moveOnPhone', () => {
  const places = [place(0, 0), place(6, 0, 6, 9), place(0, 5)];

  it('should go to the nearest half and close the gap', () => {
    expect(moveOnPhone(places, 0, { column: 5, row: 9 })).toEqual([
      place(6, 9),
      place(6, 0, 6, 9),
      place(0, 0),
    ]);
  });

  it('should trade places with the one beside it', () => {
    const moved = moveOnPhone(places, 0, { column: 4, row: 0 }, { column: 7, row: 2 });
    expect(moved.slice(0, 2)).toEqual([place(6, 0), place(0, 0, 6, 9)]);
    expect(nudgeOnPhone(places, 0, { column: 1, row: 0 })).toEqual(moved);
  });
});

describe('resizeOnPhone', () => {
  const pair = [place(0, 0), place(6, 0)];

  it('should push what was beside it down, or go below it', () => {
    const wide = { isWide: true, rows: 5 };
    expect(resizeOnPhone(pair, 0, wide)).toEqual([place(0, 0, 12), place(6, 5)]);
    expect(resizeOnPhone(pair, 1, wide)).toEqual([place(0, 0), place(0, 5, 12)]);
  });

  it('should only change the height of one', () => {
    expect(resizeOnPhone(pair, 1, { isWide: false, rows: 8 })).toEqual([
      place(0, 0),
      place(6, 0, 6, 8),
    ]);
  });
});
