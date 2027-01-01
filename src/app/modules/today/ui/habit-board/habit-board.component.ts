import { Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { COLUMNS, MIN_COLUMNS, Tracker } from '@modules/trackers/domain/tracker';
import { injectFocus } from '@shared/ui/inject-focus';
import { trackDrag } from '@shared/ui/track-drag';
import { layOut } from '../../domain/habit-layout';
import { HabitCard } from '../habit-card/habit-card.component';

/** A large card needs room for its buttons. */
const MIN_LARGE = 3;

interface Move {
  readonly id: string;
  /** The habit whose place it would take. */
  readonly overId: string | null;
  readonly isBack: boolean;
}

/** The habits of today. While editing they can be moved and made wider, but not logged. */
@Component({
  selector: 'app-habit-board',
  imports: [HabitCard],
  templateUrl: './habit-board.component.html',
  styleUrl: './habit-board.component.css',
})
export class HabitBoard {
  private readonly service = inject(TrackersService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focus = injectFocus();

  readonly isEditing = input(false);

  /** While its edge is dragged. */
  private readonly resized = signal<{ id: string; columns: number } | null>(null);
  protected readonly moved = signal<Move | null>(null);
  private dragListeners: AbortController | null = null;

  protected readonly maxColumns = COLUMNS;
  protected readonly habits = computed(() => {
    const resized = this.resized();
    const sizes = this.service.current().map((tracker) => ({
      tracker,
      isLarge: tracker.status === 'focus',
      columns: resized?.id === tracker.id ? resized.columns : tracker.columns,
    }));
    const widths = layOut(sizes);
    return sizes.map(({ tracker, isLarge }, index) => ({
      tracker,
      isLarge,
      columns: widths[index] ?? COLUMNS,
      minColumns: minColumnsOf(tracker),
    }));
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dragListeners?.abort());
  }

  /** Up to the end of its row, because further than that it would jump to the next one. */
  protected startResize(down: PointerEvent, tracker: Tracker, item: HTMLElement): void {
    const list = item.parentElement;
    if (down.button !== 0 || !list) return;
    down.preventDefault();
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const { left: start, width } = list.getBoundingClientRect();
    const column = (width + gap) / COLUMNS;
    const { left } = item.getBoundingClientRect();
    const most = COLUMNS - Math.round((left - start) / column);
    this.follow(down, {
      move: ({ clientX }) => {
        const columns = Math.round((clientX - left + gap) / column);
        const id = tracker.id;
        this.resized.set({ id, columns: Math.max(minColumnsOf(tracker), Math.min(most, columns)) });
      },
      drop: () => {
        const columns = this.resized()?.columns;
        if (columns) void this.service.resize(tracker.id, columns);
      },
      clear: () => this.resized.set(null),
    });
  }

  protected resizeWithKeys(event: KeyboardEvent, tracker: Tracker, columns: number): void {
    const change = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (change === undefined) return;
    event.preventDefault();
    void this.service.resize(tracker.id, Math.max(minColumnsOf(tracker), columns + change));
  }

  protected startMove(down: PointerEvent, id: string): void {
    if (down.button !== 0) return;
    this.follow(down, {
      move: (pointer) => {
        const ids = this.habits().map(({ tracker }) => tracker.id);
        const over = this.habitAt(pointer);
        const overId = over === id ? null : over;
        const isBack = overId !== null && ids.indexOf(overId) < ids.indexOf(id);
        this.moved.set({ id, overId, isBack });
      },
      drop: () => {
        const overId = this.moved()?.overId;
        if (overId) void this.service.place(id, overId);
      },
      clear: () => this.moved.set(null),
    });
  }

  protected moveWithKeys(event: KeyboardEvent, index: number): void {
    const places = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (places === undefined) return;
    event.preventDefault();
    const [habit, other] = [this.habits()[index], this.habits()[index + places]];
    if (!habit || !other) return;
    void this.service.place(habit.tracker.id, other.tracker.id);
    this.focus(`[data-habit=${JSON.stringify(habit.tracker.id)}] .mover`);
  }

  private follow(
    down: PointerEvent,
    drag: { move: (pointer: PointerEvent) => void; drop: () => void; clear: () => void },
  ): void {
    this.dragListeners?.abort();
    this.dragListeners = trackDrag(down, {
      move: drag.move,
      drop: () => {
        drag.drop();
        drag.clear();
      },
      cancel: drag.clear,
    });
  }

  private habitAt({ clientX, clientY }: PointerEvent): string | null {
    const items = this.element.nativeElement.querySelectorAll<HTMLElement>('[data-habit]');
    const item = [...items].find((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
    });
    return item?.dataset['habit'] ?? null;
  }
}

function minColumnsOf({ status }: Tracker): number {
  return status === 'focus' ? MIN_LARGE : MIN_COLUMNS;
}
