import { layOut } from '@modules/today/domain/habit-layout';

const large = { isLarge: true, columns: null };
const small = { isLarge: false, columns: null };

describe('layOut', () => {
  it.each([
    ['fit on one row', [large, large, small, small], [4, 4, 2, 2]],
    ['fill a row that is not full', [large, large, large, small, small, small], [4, 4, 4, 4, 4, 4]],
    ['not stretch a small one too far', [large, large, large, small], [4, 4, 4, 6]],
    ['keep a width that was chosen', [{ ...large, columns: 3 }, large, small], [3, 6, 3]],
    ['leave room beside one that was chosen', [{ ...small, columns: 5 }], [5]],
  ])('should %s', (_, habits, widths) => {
    expect(layOut(habits)).toEqual(widths);
  });
});
