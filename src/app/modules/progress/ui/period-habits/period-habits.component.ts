import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { HabitEditor } from '../habit-editor/habit-editor.component';
import { PeriodSummary } from '../../domain/period-summary';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { streakOf } from '@modules/trackers/domain/streak';
import { TodayService } from '@modules/today/application/today.service';
import { Target, Tracker } from '@modules/trackers/domain/tracker';
import { TrackerDay } from '@modules/trackers/domain/tracker-days';
import { TrackerLog } from '@modules/trackers/ui/tracker-log/tracker-log.component';
import { addDays, daysBetween, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { describeTotal, describeTracker } from '@modules/trackers/ui/tracker-text';
import {
  countOf,
  formatMonth,
  formatPeriod,
  formatPercent,
  formatShortDay,
  formatShortWeekday,
  roundTo,
} from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { trackDrag } from '@shared/ui/track-drag';

/** Habits and days to move by. */
const ROW_STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};
/** In a year each column is a week of one habit. */
const GRID_STEPS: typeof ROW_STEPS = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [0, -7],
  ArrowRight: [0, 7],
};

interface Drag {
  readonly id: string;
  /** The habit whose place it would take. */
  readonly overId: string | null;
  readonly isUp: boolean;
}

/**
 * Every habit against every day of a week, month or year. Choosing a box corrects that day. Habits
 * are also added, changed and put in order here.
 */
@Component({
  selector: 'app-period-habits',
  imports: [HabitEditor, TrackerLog],
  host: { class: 'card' },
  templateUrl: './period-habits.component.html',
  styleUrl: './period-habits.component.css',
})
export class PeriodHabits {
  private readonly service = inject(TrackersService);
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly summary = input.required<PeriodSummary>();
  readonly previous = input.required<PeriodSummary>();

  protected readonly kind = computed(() => this.summary().kind);

  protected readonly before = computed(() =>
    this.kind() === 'week' ? 'the week before' : formatPeriod(this.kind(), this.previous().first),
  );
  protected readonly axis = computed(() =>
    this.summary().days.map(({ date }, index) => {
      if (this.kind() === 'week') return `${formatShortWeekday(date)} ${Number(date.slice(8))}`;
      return index === 0 || (index + 1) % 5 === 0 ? String(index + 1) : '';
    }),
  );

  /** The row of the first day in a year, from 1 for Monday. */
  protected readonly start = computed(() => {
    const { first } = this.summary();
    return daysBetween(startOfWeek(first), first) + 1;
  });
  protected readonly weeks = computed(() =>
    Math.ceil((this.start() - 1 + this.summary().days.length) / 7),
  );
  protected readonly months = computed(() =>
    this.kind() !== 'year'
      ? []
      : this.summary()
          .days.map(({ date }, index) => ({ date, index }))
          .filter(({ date }) => date.endsWith('-01'))
          .map(({ date, index }) => ({
            name: formatMonth(date),
            column: Math.floor((this.start() - 1 + index) / 7) + 1,
          })),
  );

  protected readonly habits = computed(() =>
    this.summary().habits.map(({ tracker, days, share, average, missedInARow }) => {
      const last = this.previous().habits.find((habit) => habit.tracker.id === tracker.id);
      const { target } = tracker;
      const isYear = this.kind() === 'year';
      const hasAmounts = this.kind() === 'week' && target.kind !== 'check';
      const keptDays = days.filter((day) => day.isKept).length;
      const { best, unit } = streakOf(tracker, this.today());
      return {
        tracker,
        tone: this.service.tones().get(tracker.id),
        description: describeTracker(tracker),
        days: days.map((day) => ({
          ...day,
          title: titleOf(day, target),
          text: hasAmounts && day.amount !== null ? String(day.amount) : '',
        })),
        summary: `Kept on ${countOf(keptDays, 'day')}`,
        share: formatPercent(share),
        change: changeOf(share, last?.share ?? null),
        facts: [
          ...(isYear ? [{ label: 'Days kept', value: String(keptDays) }] : []),
          {
            label: 'Average day',
            value:
              target.kind === 'check' || average === null
                ? '–'
                : describeTotal(roundTo(average, 1), target.unit),
          },
          {
            label: 'A miss lasts',
            value: missedInARow === null ? '–' : countOf(roundTo(missedInARow, 1), 'day'),
          },
          ...(isYear ? [{ label: 'Best run ever', value: countOf(best, unit) }] : []),
        ],
      };
    }),
  );

  /** The id of the habit being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);
  /** The ones without a row, which can still be edited. */
  protected readonly paused = computed(() => {
    const shown = new Set(this.summary().habits.map(({ tracker }) => tracker.id));
    return this.service.trackers().filter(({ id }) => !shown.has(id));
  });
  protected readonly editedPaused = computed(() =>
    this.paused().find(({ id }) => id === this.editing()),
  );

  protected readonly drag = signal<Drag | null>(null);
  private dragListeners: AbortController | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dragListeners?.abort());
  }

  /** On its own, so that a new amount in the same period doesn't close what is open. */
  private readonly shown = computed(() => `${this.kind()} ${this.summary().first}`);
  /** The amount being corrected. */
  protected readonly chosen = linkedSignal<string, { id: string; day: LocalDate } | null>({
    source: this.shown,
    computation: () => null,
  });

  /** Only one day of each habit is in the tab order; arrow keys reach the others. */
  private readonly lastFocused = signal<LocalDate | null>(null);
  protected readonly tabStop = computed(() => {
    const days = this.summary().days.filter((day) => !day.isFuture);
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

  /** Gives focus back to what opened the form, or to the button to add one after deleting. */
  protected close(): void {
    const id = JSON.stringify(this.editing());
    this.editing.set(null);
    this.focus(`[data-habit=${id}] .pencil`, `[data-paused=${id}]`, '.add');
  }

  protected startDrag(down: PointerEvent, id: string): void {
    if (down.button !== 0) return;
    this.dragListeners?.abort();
    this.dragListeners = trackDrag(down, {
      move: (pointer) => {
        const ids = this.habits().map(({ tracker }) => tracker.id);
        const over = this.habitAt(pointer);
        const overId = over === id ? null : over;
        this.drag.set({
          id,
          overId,
          isUp: overId !== null && ids.indexOf(overId) < ids.indexOf(id),
        });
      },
      drop: () => {
        const overId = this.drag()?.overId;
        if (overId) void this.service.place(id, overId);
        this.drag.set(null);
      },
      cancel: () => this.drag.set(null),
    });
  }

  private habitAt({ clientX, clientY }: PointerEvent): string | null {
    const rows = this.element.nativeElement.querySelectorAll<HTMLElement>('[data-habit]');
    const row = [...rows].find((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
    });
    return row?.dataset['habit'] ?? null;
  }

  protected moveHabit(event: KeyboardEvent, row: number): void {
    const places = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (places === undefined) return;
    event.preventDefault();
    const [habit, other] = [this.habits()[row], this.habits()[row + places]];
    if (!habit || !other) return;
    void this.service.place(habit.tracker.id, other.tracker.id);
    this.focus(`[data-habit=${JSON.stringify(habit.tracker.id)}] .grip`);
  }

  protected focusDay(day: LocalDate): void {
    this.lastFocused.set(day);
  }

  protected move(event: KeyboardEvent, row: number, day: LocalDate): void {
    const step = (this.kind() === 'year' ? GRID_STEPS : ROW_STEPS)[event.key];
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

/** The difference in points, such as "+6%". */
function changeOf(
  share: number | null,
  last: number | null,
): { points: number; text: string } | null {
  if (share === null || last === null) return null;
  const points = Math.round(share * 100) - Math.round(last * 100);
  if (points === 0) return { points, text: 'same' };
  return { points, text: points > 0 ? `+${points}%` : `−${-points}%` };
}
