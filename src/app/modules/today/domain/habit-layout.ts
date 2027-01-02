import { COLUMNS, Place } from '@modules/trackers/domain/tracker';

/** In columns and rows. Two small habits are as tall as a large one. */
const USUAL = { large: { columns: 4, rows: 8 }, small: { columns: 4, rows: 4 } } as const;
const SMALLEST = { large: { columns: 3, rows: 6 }, small: { columns: 2, rows: 4 } } as const;

export interface Habit {
  readonly isLarge: boolean;
  /** `null` until something is moved. */
  readonly place: Place | null;
  /** What its content needs, when that is known. */
  readonly minRows?: number;
}

/** A column and a row. */
export interface Cell {
  readonly column: number;
  readonly row: number;
}

/** Where each side is, in columns and rows. */
export interface Edges {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * Where each habit is. One without a place gets the first one that is free, and one or two that were
 * never placed share the whole width.
 */
export function arrange(habits: readonly Habit[]): Place[] {
  const places = habits.map(({ place }) => place);
  const isShared = habits.length < 3 && places.every((place) => place === null);
  habits.forEach(({ isLarge, place }, index) => {
    const taken = places.filter((other) => other !== null);
    const usual = USUAL[isLarge ? 'large' : 'small'];
    const size = isShared ? { ...usual, columns: COLUMNS / habits.length } : usual;
    places[index] = place ? inside(place) : firstFree(size, taken);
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
 * Moves some of its edges. What touches the left, right or upper edge gets smaller or larger along, as
 * long as it stays large enough and has the room, and what is right below follows the lower edge.
 */
export function resize(
  places: readonly Place[],
  habits: readonly Pick<Habit, 'isLarge' | 'minRows'>[],
  index: number,
  to: Partial<Edges>,
): Place[] {
  const start = placeAt(places, index);
  const smallest = (at: number) => {
    const { columns, rows } = SMALLEST[habits[at]?.isLarge ? 'large' : 'small'];
    return { columns, rows: Math.max(rows, habits[at]?.minRows ?? 0) };
  };
  const { columns: minColumns, rows: minRows } = smallest(index);
  const highest = places.map((place, at) => {
    if (at === index || !sharesColumns(place, start) || bottom(place) > start.row) return 0;
    return bottom(place) === start.row ? place.row + smallest(at).rows : bottom(place);
  });
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  const left = clamp(to.left ?? start.column, 0, right(start) - minColumns);
  const end = clamp(to.right ?? right(start), left + minColumns, COLUMNS);
  const top = clamp(
    to.top ?? start.row,
    Math.min(start.row, Math.max(...highest)),
    Math.max(start.row, bottom(start) - minRows),
  );
  const low = Math.max(top + minRows, to.bottom ?? bottom(start));
  const resized = { column: left, row: top, columns: end - left, rows: low - top };

  const pulled = pullUp(places, index, Math.max(0, bottom(start) - low));
  const isFree = (place: Place, at: number) =>
    pulled.every((other, i) => i === at || i === index || !overlaps(other, place));
  const next = pulled.map((place, at) => {
    if (at === index) return resized;
    if (bottom(place) === start.row && sharesColumns(place, start)) {
      const above = { ...place, rows: Math.max(smallest(at).rows, top - place.row) };
      return isFree(above, at) ? above : place;
    }
    if (!sharesRows(place, start)) return place;
    const isAfter = place.column === right(start);
    if (!isAfter && right(place) !== start.column) return place;
    const beside = isAfter
      ? { ...place, column: end, columns: right(place) - end }
      : { ...place, columns: left - place.column };
    return beside.columns >= smallest(at).columns && isFree(beside, at) ? beside : place;
  });
  return settle(next, { index, at: top });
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
    const inTheWay = () => settled.filter((other) => overlaps(other.place, free));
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

export function firstFree(size: Pick<Place, 'columns' | 'rows'>, taken: readonly Place[]): Place {
  for (let row = 0; ; row++) {
    for (let column = 0; column + size.columns <= COLUMNS; column++) {
      const place = { ...size, column, row };
      if (!taken.some((other) => overlaps(other, place))) {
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

function overlaps(a: Place, b: Place): boolean {
  return sharesColumns(a, b) && sharesRows(a, b);
}

export function sharesColumns(a: Place, b: Place): boolean {
  return a.column < right(b) && b.column < right(a);
}

function sharesRows(a: Place, b: Place): boolean {
  return a.row < bottom(b) && b.row < bottom(a);
}

function right({ column, columns }: Place): number {
  return column + columns;
}

export function bottom({ row, rows }: Place): number {
  return row + rows;
}
