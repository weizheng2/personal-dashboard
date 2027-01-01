import { COLUMNS, Place } from '@modules/trackers/domain/tracker';

/** In columns and rows. Two small habits are as tall as a large one. */
const USUAL = { large: { columns: 4, rows: 10 }, small: { columns: 4, rows: 5 } } as const;
const SMALLEST = { large: { columns: 3, rows: 9 }, small: { columns: 2, rows: 5 } } as const;

export interface Habit {
  readonly isLarge: boolean;
  /** `null` until something is moved. */
  readonly place: Place | null;
}

/** A column and a row. */
export interface Cell {
  readonly column: number;
  readonly row: number;
}

/** Where each habit is. One without a place gets the first one that is free. */
export function arrange(habits: readonly Habit[]): Place[] {
  const places = habits.map(({ place }) => place);
  habits.forEach(({ isLarge, place }, index) => {
    const taken = places.filter((other) => other !== null);
    places[index] = place ? inside(place) : firstFree(USUAL[isLarge ? 'large' : 'small'], taken);
  });
  return settle(places.filter((place) => place !== null));
}

/**
 * Puts a habit at a cell, and the others make room. Dropped on one that starts on the same row, they
 * trade places.
 */
export function move(places: readonly Place[], index: number, to: Cell, pointer?: Cell): Place[] {
  const start = placeAt(places, index);
  const other = pointer
    ? places.findIndex((place, at) => at !== index && contains(place, pointer))
    : -1;
  if (other !== -1 && places[other]?.row === start.row) return trade(places, index, other);
  const moved = inside({ ...start, ...to, row: Math.max(0, to.row) });
  return settle(replace(pullUp(places, index, start.rows), index, moved), {
    index,
    at: moved.row,
  });
}

/** One step in a direction, or past what is right there, for the arrow keys. */
export function nudge(places: readonly Place[], index: number, by: Cell): Place[] {
  const start = placeAt(places, index);
  if (by.column !== 0) {
    const edge = by.column < 0 ? start.column - 1 : right(start);
    const beside = { column: edge, row: start.row };
    return move(places, index, { ...start, column: start.column + by.column }, beside);
  }
  const others = places.filter((place) => sharesColumns(place, start));
  const above = others.find((place) => bottom(place) === start.row);
  const below = others.find((place) => place.row === bottom(start));
  const next = by.row < 0 ? above?.row : below && start.row + Math.ceil(below.rows / 2);
  return move(places, index, { ...start, row: next ?? start.row + by.row });
}

/**
 * What is right beside it gets wider or narrower along, as long as it stays wide enough, and what is
 * right below it follows its lower edge.
 */
export function resize(
  places: readonly Place[],
  habits: readonly Pick<Habit, 'isLarge'>[],
  index: number,
  size: Pick<Place, 'columns' | 'rows'>,
): Place[] {
  const start = placeAt(places, index);
  const smallest = (at: number) => SMALLEST[habits[at]?.isLarge ? 'large' : 'small'];
  const resized = {
    ...start,
    columns: Math.max(smallest(index).columns, Math.min(COLUMNS - start.column, size.columns)),
    rows: Math.max(smallest(index).rows, size.rows),
  };
  const followed = pullUp(places, index, Math.max(0, start.rows - resized.rows));
  const next = followed.map((place, at) => {
    if (at === index) return resized;
    const isBeside = place.column === right(start) && sharesRows(place, start);
    const columns = right(place) - right(resized);
    return isBeside && columns >= smallest(at).columns
      ? { ...place, column: right(resized), columns }
      : place;
  });
  return settle(next, { index, at: start.row });
}

/** What stands on a habit goes up when there is less of it, and so does what stands on that. */
function pullUp(places: readonly Place[], index: number, rows: number): Place[] {
  const pulled = [...places];
  const chain = [placeAt(places, index)];
  for (const from of chain) {
    places.forEach((place, at) => {
      const isBelow = place.row === bottom(from) && sharesColumns(place, from);
      if (rows === 0 || !isBelow || pulled[at] !== place) return;
      pulled[at] = { ...place, row: place.row - rows };
      chain.push(place);
    });
  }
  return pulled;
}

/** Moves down what overlaps, and closes rows that are empty from side to side. */
function settle(places: readonly Place[], first?: { index: number; at: number }): Place[] {
  const middleOf = (place: Place, index: number) =>
    first?.index === index ? first.at : place.row + place.rows / 2;
  const order = places
    .map((place, index) => ({ place, index, middle: middleOf(place, index) }))
    .sort((a, b) => a.middle - b.middle || a.place.column - b.place.column);
  const settled: { place: Place; index: number }[] = [];
  for (const { place, index } of order) {
    let free = { ...place, row: Math.max(0, place.row) };
    const inTheWay = () =>
      settled.filter((other) => sharesColumns(other.place, free) && sharesRows(other.place, free));
    for (let found = inTheWay(); found.length > 0; found = inTheWay()) {
      free = { ...free, row: Math.max(...found.map((other) => bottom(other.place))) };
    }
    settled.push({ place: free, index });
  }
  const result = [...places];
  let end = 0;
  let empty = 0;
  for (const { place, index } of settled.sort((a, b) => a.place.row - b.place.row)) {
    empty += Math.max(0, place.row - end);
    result[index] = { ...place, row: place.row - empty };
    end = Math.max(end, bottom(place));
  }
  return result;
}

function trade(places: readonly Place[], index: number, other: number): Place[] {
  const [a, b] = [placeAt(places, index), placeAt(places, other)];
  const isBefore = a.column < b.column;
  const movedA = { ...a, column: isBefore ? right(b) - a.columns : b.column };
  const movedB = { ...b, column: isBefore ? a.column : right(a) - b.columns };
  return settle(replace(replace(places, index, movedA), other, movedB), { index, at: a.row });
}

function firstFree(size: Pick<Place, 'columns' | 'rows'>, taken: readonly Place[]): Place {
  for (let row = 0; ; row++) {
    for (let column = 0; column + size.columns <= COLUMNS; column++) {
      const place = { ...size, column, row };
      if (!taken.some((other) => sharesColumns(other, place) && sharesRows(other, place))) {
        return place;
      }
    }
  }
}

function inside(place: Place): Place {
  const column = Math.max(0, Math.min(COLUMNS - place.columns, place.column));
  return { ...place, column };
}

function placeAt(places: readonly Place[], index: number): Place {
  const place = places[index];
  if (!place) throw new Error(`No habit at ${index}`);
  return place;
}

function replace(places: readonly Place[], index: number, place: Place): Place[] {
  return places.map((other, at) => (at === index ? place : other));
}

function contains(place: Place, { column, row }: Cell): boolean {
  const isInColumns = column >= place.column && column < right(place);
  return isInColumns && row >= place.row && row < bottom(place);
}

function sharesColumns(a: Place, b: Place): boolean {
  return a.column < right(b) && b.column < right(a);
}

function sharesRows(a: Place, b: Place): boolean {
  return a.row < bottom(b) && b.row < bottom(a);
}

function right({ column, columns }: Place): number {
  return column + columns;
}

function bottom({ row, rows }: Place): number {
  return row + rows;
}
