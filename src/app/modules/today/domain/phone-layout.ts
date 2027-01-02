import { COLUMNS, Place } from '@modules/trackers/domain/tracker';
import { bottom, Cell, firstFree, Habit, move, nudge, sharesColumns } from './habit-layout';

/** On a phone a habit takes half a row or all of it. */
const HALF = COLUMNS / 2;
/** Until it is known what the content needs. */
const USUAL_ROWS = 7;

/**
 * Where each habit is on a phone. They are at least as tall as they need, and there are no gaps
 * above them. One without a place gets the first one that is free, and is wide when it is large.
 */
export function arrangeOnPhone(habits: readonly Habit[]): Place[] {
  const rowsOf = ({ place, minRows }: Habit) => Math.max(place?.rows ?? 1, minRows ?? USUAL_ROWS);
  const placed = habits.filter(({ place }) => place !== null);
  const taken = pack(
    placed.flatMap((habit) => (habit.place ? [{ ...habit.place, rows: rowsOf(habit) }] : [])),
  );
  const found = new Map(placed.map((habit, index) => [habit, taken[index]]));
  const places = habits.map((habit) => {
    const known = found.get(habit);
    if (known) return known;
    const size = { columns: habit.isLarge ? COLUMNS : HALF, rows: rowsOf(habit) };
    const place = firstFree(size, taken);
    taken.push(place);
    return place;
  });
  return pack(places);
}

/** Puts a habit at a cell, on the half of the row that is nearest. */
export function moveOnPhone(
  places: readonly Place[],
  index: number,
  to: Cell,
  pointer?: Cell,
): Place[] {
  return pack(move(places, index, { ...to, column: Math.round(to.column / HALF) * HALF }, pointer));
}

/** One step in a direction, for the arrow keys. */
export function nudgeOnPhone(places: readonly Place[], index: number, by: Cell): Place[] {
  return pack(nudge(places, index, { ...by, column: by.column * HALF }));
}

/** What was beside it goes below it when there is no more room. */
export function resizeOnPhone(
  places: readonly Place[],
  index: number,
  { isWide, rows }: { readonly isWide: boolean; readonly rows: number },
): Place[] {
  const resized = places.map((place, at) => {
    if (at !== index) return place;
    const column = isWide ? 0 : place.column;
    return { ...place, column, columns: isWide ? COLUMNS : HALF, rows: Math.max(1, rows) };
  });
  return pack(resized, places);
}

/** Moves everything up as far as it goes, in the order of the rows. */
function pack(places: readonly Place[], before = places): Place[] {
  const order = before
    .map(({ row, column }, index) => ({ row, column, index }))
    .sort((a, b) => a.row - b.row || a.column - b.column);
  const packed: Place[] = [];
  const result = [...places];
  for (const { index } of order) {
    const place = places[index];
    if (!place) continue;
    const above = packed.filter((other) => sharesColumns(other, place)).map(bottom);
    const moved = { ...place, row: Math.max(0, ...above) };
    packed.push(moved);
    result[index] = moved;
  }
  return result;
}
