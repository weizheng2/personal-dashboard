import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { Month } from '../../domain/month';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { Target, Tracker } from '@modules/trackers/domain/tracker';
import { TrackerDay } from '@modules/trackers/domain/tracker-days';
import { TrackerLog } from '@modules/trackers/ui/tracker-log/tracker-log.component';
import { addDays, LocalDate } from '@shared/domain/local-date';
import { describeTotal, describeTracker } from '@modules/trackers/ui/tracker-text';
import {
  countOf,
  formatLongMonth,
  formatPercent,
  formatShortDay,
  roundTo,
} from '@shared/ui/format';

/** Habits and days to move by. */
const STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** Every habit against every day of the month. Choosing a box corrects that day. */
@Component({
  selector: 'app-month-habits',
  imports: [TrackerLog],
  host: { class: 'card' },
  templateUrl: './month-habits.component.html',
  styleUrl: './month-habits.component.css',
})
export class MonthHabits {
  private readonly service = inject(TrackersService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly month = input.required<Month>();
  readonly previous = input.required<Month>();

  protected readonly before = computed(() => formatLongMonth(this.previous().first));
  protected readonly axis = computed(() =>
    this.month().days.map((_, index) => (index === 0 || (index + 1) % 5 === 0 ? index + 1 : '')),
  );

  protected readonly habits = computed(() =>
    this.month().habits.map(({ tracker, days, share, average, missedInARow }) => {
      const last = this.previous().habits.find((habit) => habit.tracker.id === tracker.id);
      const { target } = tracker;
      return {
        tracker,
        description: describeTracker(tracker),
        days: days.map((day) => ({ ...day, title: titleOf(day, target) })),
        summary: `Kept on ${countOf(days.filter((day) => day.isKept).length, 'day')}`,
        share: formatPercent(share),
        change: changeOf(share, last?.share ?? null),
        average:
          target.kind === 'check' || average === null
            ? '–'
            : describeTotal(roundTo(average, 1), target.unit),
        missed: missedInARow === null ? '–' : countOf(roundTo(missedInARow, 1), 'day'),
      };
    }),
  );

  /** On its own, so that a new amount in the same month doesn't close what is open. */
  private readonly first = computed(() => this.month().first);
  /** The amount being corrected. */
  protected readonly chosen = linkedSignal<LocalDate, { id: string; day: LocalDate } | null>({
    source: this.first,
    computation: () => null,
  });

  /** Only one day of each habit is in the tab order; arrow keys reach the others. */
  private readonly lastFocused = signal<LocalDate | null>(null);
  protected readonly tabStop = computed(() => {
    const days = this.month().days.filter((day) => !day.isFuture);
    return (days.find((day) => day.date === this.lastFocused()) ?? days.at(-1))?.date;
  });

  /** A tick changes at once. An amount has to be typed first. */
  protected choose(tracker: Tracker, day: LocalDate): void {
    if (tracker.target.kind === 'check') {
      void this.service.toggle(tracker.id, day);
      return;
    }
    const chosen = this.chosen();
    const isSame = chosen?.id === tracker.id && chosen.day === day;
    this.chosen.set(isSame ? null : { id: tracker.id, day });
  }

  protected focusDay(day: LocalDate): void {
    this.lastFocused.set(day);
  }

  protected move(event: KeyboardEvent, row: number, day: LocalDate): void {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const [rows, days] = step;
    this.element.nativeElement
      .querySelector<HTMLButtonElement>(`[data-box="${row + rows} ${addDays(day, days)}"]:enabled`)
      ?.focus();
  }
}

function titleOf({ date, amount, isKept }: TrackerDay, target: Target): string {
  const day = formatShortDay(date);
  if (target.kind === 'check') return `${day}: ${isKept ? 'done' : 'not done'}`;
  return `${day}: ${amount === null ? 'not logged' : `${amount} ${target.unit}`}`;
}

/** The difference in points, such as "+6". */
function changeOf(share: number | null, last: number | null): string {
  if (share === null || last === null) return '';
  const points = Math.round(share * 100) - Math.round(last * 100);
  if (points === 0) return 'same';
  return points > 0 ? `+${points}` : `−${-points}`;
}
