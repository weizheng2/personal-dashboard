import { Component, computed, input } from '@angular/core';
import { Streak } from '@modules/trackers/domain/streak';
import { countOf } from '@shared/ui/format';

/** From how many days in a row, and its icon: a spark, a bolt, a flame, a fire and a crown. All are 20 high. */
const MARKS = [
  {
    from: 1,
    path: 'M12 2c.8 5.600 4.400 9.200 10 10-5.600.8-9.200 4.400-10 10-.8-5.600-4.400-9.200-10-10 5.600-.8 9.200-4.400 10-10Z',
  },
  { from: 3, path: 'M13.500 2 4.500 13.500H11L9.500 22l9.500-12h-6.500Z' },
  {
    from: 7,
    path: 'M12.500 2c.35 4.500 6 7 6 13.300a6.700 6.700 0 0 1-13.400 0c0-3 1.500-4.800 3-6.200.2 1.900.9 3 2 3.600.45-4 .2-7.400 2.400-10.700Z',
  },
  {
    from: 30,
    path: 'M12.500 2c.4 4.200 7 6.600 7 12.800a7.200 7.200 0 0 1-14.400 0c0-3.100 1.600-5 3.300-6.400.2 1.900.9 3.100 2.100 3.600.5-3.900.4-6.800 2-10ZM12 12.500c-.6 2-2.800 2.800-2.800 5.200a2.800 2.800 0 0 0 5.600 0c0-2.400-2.200-3.200-2.800-5.200Z',
  },
  {
    from: 100,
    path: 'M2 6.500 7.300 11 12 2.500 16.700 11 22 6.500 19.700 17.500H4.300ZM4.300 19h15.400v3H4.300Z',
  },
];

/** How long a streak is, as a number and an icon that grows with it. */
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
