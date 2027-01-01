import { Component, computed, input } from '@angular/core';
import { Streak } from '@modules/trackers/domain/streak';
import { countOf } from '@shared/ui/format';

/** From how many days in a row, and its icon: a spark, a bolt, a flame, a fire and a crown. */
const MARKS = [
  {
    from: 1,
    path: 'M12 4c.6 4.500 3.500 7.400 8 8-4.500.6-7.400 3.500-8 8-.6-4.500-3.500-7.400-8-8 4.500-.6 7.400-3.500 8-8Z',
  },
  { from: 3, path: 'M13.500 2 4.500 13.500H11L9.500 22l9.500-12h-6.500Z' },
  {
    from: 7,
    path: 'M12.500 2c.3 4 5.500 6.300 5.500 12a6 6 0 0 1-12 0c0-2.700 1.300-4.300 2.700-5.600.2 1.700.8 2.700 1.800 3.200.4-3.600.2-6.600 2-9.600Z',
  },
  {
    from: 30,
    path: 'M12.500 1c.4 4.300 7 7 7 13.500a7.500 7.500 0 0 1-15 0c0-3.200 1.600-5.200 3.300-6.700.2 2 .9 3.200 2.100 3.700.5-4 .4-7.200 2.600-10.500ZM12 12.500c-.6 2-2.800 2.800-2.800 5.200a2.800 2.800 0 0 0 5.600 0c0-2.400-2.200-3.200-2.800-5.200Z',
  },
  {
    from: 100,
    path: 'M2.500 7 7.500 11.500 12 4l4.500 7.500 5-4.500L19.500 17h-15ZM4.500 18.500h15V21h-15Z',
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
