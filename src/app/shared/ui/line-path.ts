/** A line through heights from 0 to 100, one unit apart, that breaks where there is none. */
export function linePath(heights: readonly (number | null)[]): string {
  return heights
    .map((height, index) => {
      if (height === null) return '';
      const isStart = (heights[index - 1] ?? null) === null;
      return `${isStart ? 'M' : 'L'}${index + 0.5} ${100 - height}`;
    })
    .join('');
}

/** The space under the same line, closed at the bottom of each part. */
export function areaPath(heights: readonly (number | null)[]): string {
  return heights
    .map((height, index) => {
      if (height === null) return '';
      const x = index + 0.5;
      const isStart = (heights[index - 1] ?? null) === null;
      const isEnd = (heights[index + 1] ?? null) === null;
      return `${isStart ? `M${x} 100` : ''}L${x} ${100 - height}${isEnd ? `L${x} 100Z` : ''}`;
    })
    .join('');
}
