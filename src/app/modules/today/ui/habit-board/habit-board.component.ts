import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { COLUMNS, Place } from '@modules/trackers/domain/tracker';
import { injectFocus } from '@shared/ui/inject-focus';
import { trackDrag } from '@shared/ui/track-drag';
import { arrange, Cell, move, nudge, resize } from '../../domain/habit-layout';
import { HabitCard } from '../habit-card/habit-card.component';

/** Of a row without the gap, in rem, as in the styles. */
const ROW_HEIGHT = 0.5;

const STEPS: Readonly<Record<string, Cell>> = {
  ArrowLeft: { column: -1, row: 0 },
  ArrowRight: { column: 1, row: 0 },
  ArrowUp: { column: 0, row: -1 },
  ArrowDown: { column: 0, row: 1 },
};

type Side = 'width' | 'height' | 'both';

/** The habits of today. While editing they can be moved and resized, but not logged. */
@Component({
  selector: 'app-habit-board',
  imports: [HabitCard],
  templateUrl: './habit-board.component.html',
  styleUrl: './habit-board.component.css',
})
export class HabitBoard {
  private readonly service = inject(TrackersService);
  private readonly focus = injectFocus();

  readonly isEditing = input(false);

  /** In the order of the trackers, like `places`. */
  private readonly list = computed(() =>
    this.service.current().map((tracker) => ({
      tracker,
      isLarge: tracker.status === 'focus',
      place: tracker.place,
    })),
  );
  private readonly places = computed(() => arrange(this.list()));

  /** How it would be if the habit were dropped now. */
  protected readonly drag = signal<{ id: string; places: readonly Place[] } | null>(null);
  private dragListeners: AbortController | null = null;

  protected readonly maxColumns = COLUMNS;
  /** In reading order, which only changes after a drop: a dragged element has to stay in place. */
  protected readonly habits = computed(() => {
    const places = this.places();
    return this.list()
      .flatMap(({ tracker, isLarge }, index) => {
        const place = places[index];
        return place ? [{ tracker, isLarge, index, place }] : [];
      })
      .sort((a, b) => a.place.row - b.place.row || a.place.column - b.place.column)
      .map((habit) => ({ ...habit, place: this.drag()?.places[habit.index] ?? habit.place }));
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dragListeners?.abort());
  }

  protected startMove(down: PointerEvent, index: number, item: HTMLElement): void {
    const grid = this.gridOf(item);
    const places = this.places();
    const start = places[index];
    if (down.button !== 0 || !grid || !start) return;
    const { left, top } = item.getBoundingClientRect();
    this.follow(down, index, (pointer) => {
      const columns = (pointer.pageX - down.pageX) / grid.column;
      const rows = (pointer.pageY - down.pageY) / grid.row;
      const to = {
        column: Math.round(start.column + columns),
        row: Math.round(start.row + rows),
      };
      const under = {
        column: Math.floor(start.column + columns + (down.clientX - left) / grid.column),
        row: Math.floor(start.row + rows + (down.clientY - top) / grid.row),
      };
      return move(places, index, to, under);
    });
  }

  protected moveWithKeys(event: KeyboardEvent, index: number): void {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    this.save(nudge(this.places(), index, step));
    this.focusOn(index, '.mover');
  }

  protected startResize(down: PointerEvent, index: number, item: HTMLElement, side: Side): void {
    const grid = this.gridOf(item);
    const places = this.places();
    const start = places[index];
    if (down.button !== 0 || !grid || !start) return;
    down.preventDefault();
    // What is inside can make it taller than the rows it takes.
    const height = item.offsetHeight + grid.gap;
    this.follow(down, index, (pointer) => {
      const columns = Math.round(start.columns + (pointer.pageX - down.pageX) / grid.column);
      const rows = Math.round((height + pointer.pageY - down.pageY) / grid.row);
      return resize(places, this.list(), index, {
        columns: side === 'height' ? start.columns : columns,
        rows: side === 'width' ? start.rows : rows,
      });
    });
  }

  protected resizeWithKeys(event: KeyboardEvent, index: number, side: Side): void {
    const step = STEPS[event.key];
    const start = this.places()[index];
    if (!step || !start || (side === 'width' ? step.column : step.row) === 0) return;
    event.preventDefault();
    const size = { columns: start.columns + step.column, rows: start.rows + step.row };
    this.save(resize(this.places(), this.list(), index, size));
    this.focusOn(index, side === 'width' ? '.edge.right' : '.edge.bottom');
  }

  private follow(
    down: PointerEvent,
    index: number,
    placesAt: (pointer: PointerEvent) => readonly Place[],
  ): void {
    const id = this.list()[index]?.tracker.id ?? '';
    this.dragListeners?.abort();
    this.dragListeners = trackDrag(down, {
      move: (pointer) => this.drag.set({ id, places: placesAt(pointer) }),
      drop: () => {
        const places = this.drag()?.places;
        if (places) this.save(places);
        this.drag.set(null);
      },
      cancel: () => this.drag.set(null),
    });
  }

  private save(places: readonly Place[]): void {
    const found = this.list().flatMap(({ tracker }, index): [string, Place][] => {
      const place = places[index];
      return place ? [[tracker.id, place]] : [];
    });
    void this.service.arrange(new Map(found));
  }

  private focusOn(index: number, control: string): void {
    this.focus(`[data-habit=${JSON.stringify(this.list()[index]?.tracker.id)}] ${control}`);
  }

  /** The size of a column and a row in pixels, each with the gap after it. */
  private gridOf(item: HTMLElement): { column: number; row: number; gap: number } | null {
    const list = item.parentElement;
    if (!list) return null;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return { column: (list.clientWidth + gap) / COLUMNS, row: ROW_HEIGHT * rem + gap, gap };
  }
}
