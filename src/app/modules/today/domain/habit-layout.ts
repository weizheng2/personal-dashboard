import { COLUMNS } from '@modules/trackers/domain/tracker';

/** In columns. */
const USUAL = { large: 4, small: 2 } as const;
/** A small habit is hard to read when it is stretched further than this. */
const WIDEST_SMALL = 6;

export interface HabitSize {
  readonly isLarge: boolean;
  /** `null` until it is changed. */
  readonly columns: number | null;
}

/** Shares what is left of each row among the habits whose width was never changed. */
export function layOut(habits: readonly HabitSize[]): number[] {
  const widths = habits.map(
    ({ isLarge, columns }) => columns ?? USUAL[isLarge ? 'large' : 'small'],
  );
  for (const row of rowsOf(widths)) {
    let left = COLUMNS - row.reduce((total, index) => total + (widths[index] ?? 0), 0);
    const canGrow = (index: number) =>
      habits[index]?.columns === null &&
      (habits[index].isLarge || (widths[index] ?? 0) < WIDEST_SMALL);
    while (left > 0 && row.some(canGrow)) {
      for (const index of row.filter(canGrow).slice(0, left)) {
        widths[index] = (widths[index] ?? 0) + 1;
        left--;
      }
    }
  }
  return widths;
}

/** The places in the list of what fits on each row. */
function rowsOf(widths: readonly number[]): number[][] {
  const rows: number[][] = [];
  let used = COLUMNS;
  widths.forEach((width, index) => {
    if (used + width > COLUMNS) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)?.push(index);
    used += width;
  });
  return rows;
}
