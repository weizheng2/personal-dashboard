import { Component, computed, input } from '@angular/core';
import { Streak } from '@modules/trackers/domain/streak';
import { countOf } from '@shared/ui/format';

/** From how many days in a row, and a fire that grows: an outline, a flame and three flames. */
const MARKS = [
  {
    from: 1,
    path: 'M12.5 2c.35 4.5 6 7 6 13.3a6.7 6.7 0 0 1 -13.4 0c0 -3 1.5 -4.8 3 -6.2c.2 1.9 .9 3 2 3.6c.45 -4 .2 -7.4 2.4 -10.7ZM12.7 8c.6 2.6 3.2 4.2 3.2 7.5a4.1 4.1 0 0 1-8.2 0c0-.6.1-1.1.3-1.6.7.7 1.600 1 2.800 1.100 1.300-1.900 1.500-4.600 1.900-7Z',
  },
  {
    from: 7,
    path: 'M12.5 2c.35 4.5 6 7 6 13.3a6.7 6.7 0 0 1 -13.4 0c0 -3 1.5 -4.8 3 -6.2c.2 1.9 .9 3 2 3.6c.45 -4 .2 -7.4 2.4 -10.7Z',
  },
  {
    from: 30,
    path: 'M12 2c.5 3 3.2 4.600 3.900 7.600.800-.700 1.300-1.700 1.400-2.900C19.500 9 20.500 11.800 20.500 14.200a8.500 7.800 0 0 1-17 0c0-2.400 1-5 3.200-7.200.100 1.300.600 2.300 1.500 2.900C8.800 6.800 11.500 5 12 2ZM12 12c-.500 2-3 3-3 5.300a3 3 0 0 0 6 0c0-2.300-2.500-3.300-3-5.300Z',
  },
];

/** How long a streak is, as a number and a fire that grows with it. */
@Component({
  selector: 'app-streak-mark',
  host: { '[title]': 'text()' },
  templateUrl: './streak-mark.component.html',
  styleUrl: './streak-mark.component.css',
})
export class StreakMark {
  readonly streak = input.required<Streak>();

  protected readonly text = computed(() => {
    const { current, unit } = this.streak();
    return current === 0 ? '' : `${countOf(current, unit)} in a row`;
  });
  protected readonly path = computed(() => {
    const { current, unit } = this.streak();
    const days = unit === 'week' ? current * 7 : current;
    return MARKS.filter(({ from }) => days >= from).at(-1)?.path;
  });
}
