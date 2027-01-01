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
    path: 'M12 2c.45 3 2.9 4.6 3.5 7.6.7-1.3 1.4-3.1 1.5-5.4 2 3 2.7 6.800 2.700 10a7.700 7.800 0 0 1-15.400 0c0-3.200.700-6.700 2.700-9.700.100 2.200.700 4 1.500 5.400.600-3.100 3.050-4.900 3.500-7.900ZM12 11.500c-.500 2.200-2.900 3.200-2.900 5.700a2.900 2.900 0 0 0 5.800 0c0-2.500-2.400-3.500-2.900-5.700Z',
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
