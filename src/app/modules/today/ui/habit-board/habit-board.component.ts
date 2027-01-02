import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { COLUMNS, Place } from '@modules/trackers/domain/tracker';
import { injectFocus } from '@shared/ui/inject-focus';
import { injectMediaQuery, NARROW } from '@shared/ui/inject-media-query';
import { trackDrag } from '@shared/ui/track-drag';
import { trackHold } from '@shared/ui/track-hold';
import { arrange, Cell, Edges, move, nudge, resize } from '../../domain/habit-layout';
import {
  arrangeOnPhone,
  moveOnPhone,
  nudgeOnPhone,
  resizeOnPhone,
} from '../../domain/phone-layout';
import { HabitCard } from '../habit-card/habit-card.component';

/** Of a row without the gap, in rem, as in the styles. */
const ROW_HEIGHT = 0.5;
/** How much of the row a card has to reach over on a phone to take all of it. */
const WIDE_FROM = 0.7;

const STEPS: Readonly<Record<string, Cell>> = {
  ArrowLeft: { column: -1, row: 0 },
  ArrowRight: { column: 1, row: 0 },
  ArrowUp: { column: 0, row: -1 },
  ArrowDown: { column: 0, row: 1 },
};

type Side = keyof Edges;

const SIDES: readonly { name: Side; label: string; isUpright: boolean }[] = [
  { name: 'left', label: 'Left', isUpright: true },
  { name: 'right', label: 'Right', isUpright: true },
  { name: 'top', label: 'Top', isUpright: false },
  { name: 'bottom', label: 'Bottom', isUpright: false },
];

const CORNERS: readonly { name: string; sides: readonly Side[] }[] = [
  { name: 'top-left', sides: ['top', 'left'] },
  { name: 'top-right', sides: ['top', 'right'] },
  { name: 'bottom-left', sides: ['bottom', 'left'] },
  { name: 'bottom-right', sides: ['bottom', 'right'] },
];

/**
 * The habits of today. While editing they can be moved and resized, but not logged. A phone has its
 * own layout, where a habit also moves when it is held.
 */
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
  /** Asks to change the habit itself. */
  readonly opened = output<string>();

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

  protected readonly isNarrow = injectMediaQuery(NARROW);
  /** The rows that the content of each habit needs on a phone. */
  private readonly needed = signal<ReadonlyMap<string, number>>(new Map(), { equal: isSameMap });
  /** Goes up when the cards may need another height. */
  private readonly resized = signal(0);
  /** On a phone: how it would be if the one that is held were dropped now. */
  protected readonly held = signal<{ id: string; places: readonly Place[] } | null>(null);

  protected readonly maxColumns = COLUMNS;
  protected readonly sides = SIDES;
  protected readonly corners = CORNERS;
  private readonly inReadingOrder = computed(() => {
    const places = this.places();
    return this.list()
      .flatMap(({ tracker, isLarge }, index) => {
        const place = places[index];
        return place ? [{ tracker, isLarge, index, place }] : [];
      })
      .sort((a, b) => a.place.row - b.place.row || a.place.column - b.place.column);
  });
  /** In the same order, each as tall as was chosen. */
  private readonly phoneHabits = computed(() =>
    this.inReadingOrder().map(({ tracker: { id, phonePlace }, isLarge }) => {
      return { id, isLarge, place: phonePlace, minRows: this.needed().get(id) };
    }),
  );
  private readonly phonePlaces = computed(() => arrangeOnPhone(this.phoneHabits()));

  /** In the order they are read, which only changes after a drop: a dragged element has to stay. */
  protected readonly habits = computed(() => {
    const habits = this.inReadingOrder();
    if (!this.isNarrow()) {
      return habits.map((habit) => {
        return { ...habit, place: this.drag()?.places[habit.index] ?? habit.place };
      });
    }
    const held = this.held()?.places;
    const places = held
      ? arrangeOnPhone(
          this.phoneHabits().map((habit, at) => ({ ...habit, place: held[at] ?? habit.place })),
        )
      : this.phonePlaces();
    return habits
      .map((habit, at) => ({
        habit,
        place: places[at] ?? habit.place,
        settled: this.phonePlaces()[at] ?? habit.place,
      }))
      .sort((a, b) => a.settled.row - b.settled.row || a.settled.column - b.settled.column)
      .map(({ habit, place }) => {
        return { ...habit, place, isLarge: habit.isLarge && place.columns === COLUMNS };
      });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dragListeners?.abort());
    // Otherwise the page scrolls with the finger, or a menu opens over what is held. A browser only
    // asks before it scrolls when this is there from the start.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const keepStill = (event: Event) => {
      if (this.held()) event.preventDefault();
    };
    host.addEventListener('touchmove', keepStill, { passive: false });
    host.addEventListener('contextmenu', keepStill);

    const again = () => this.resized.update((times) => times + 1);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(again);
      observer.observe(host);
      inject(DestroyRef).onDestroy(() => observer.disconnect());
    }
    afterRenderEffect(() => {
      this.habits();
      this.resized();
      const item = host.querySelector('li');
      if (!this.isNarrow() || !item) return;
      const rows = this.measure(item).map(({ minRows }) => minRows);
      // Nothing has a height in a test.
      if (rows.some((row) => row <= 1)) return;
      this.needed.set(
        new Map(this.list().map(({ tracker }, index) => [tracker.id, rows[index] ?? 1])),
      );
    });
  }

  /** On a phone, from anywhere on a card that isn't a control. */
  protected hold(down: PointerEvent, id: string, item: HTMLElement): void {
    const control = (down.target as Element).closest('button, input, select');
    const isFree = !control || control.classList.contains('mover');
    const grid = this.gridOf(item);
    const places = this.phonePlaces();
    const at = this.phoneHabits().findIndex((habit) => habit.id === id);
    const start = places[at];
    if (!this.isNarrow() || down.button !== 0 || !isFree || !grid || !start) return;
    const from = { x: down.pageX, y: down.pageY };
    const { left, top } = item.getBoundingClientRect();
    const inside = { x: (down.clientX - left) / grid.column, y: (down.clientY - top) / grid.row };
    this.dragListeners?.abort();
    this.dragListeners = trackHold(down, {
      start: () => this.held.set({ id, places: this.chosen(places) }),
      move: (x, y) => {
        const column = start.column + (x + window.scrollX - from.x) / grid.column;
        const row = start.row + (y + window.scrollY - from.y) / grid.row;
        const under = { column: Math.floor(column + inside.x), row: Math.floor(row + inside.y) };
        const next = moveOnPhone(places, at, { column, row: Math.round(row) }, under);
        this.held.set({ id, places: this.chosen(next) });
      },
      drop: () => this.dropOnPhone(),
      cancel: () => this.held.set(null),
    });
  }

  /** On a phone, from the corner of a card that is next to the other half. */
  protected startSizing(down: PointerEvent, id: string, item: HTMLElement): void {
    const grid = this.gridOf(item);
    if (down.button !== 0 || !grid) return;
    down.preventDefault();
    const { left, right, top } = item.getBoundingClientRect();
    const isOnRight = this.isOnRight(id);
    const width = (item.parentElement?.clientWidth ?? 0) * WIDE_FROM;
    const pageTop = top + window.scrollY;
    this.dragListeners?.abort();
    this.dragListeners = trackDrag(down, {
      move: (pointer) => {
        const isWide = (isOnRight ? right - pointer.clientX : pointer.clientX - left) > width;
        const rows = Math.round((pointer.pageY - pageTop + grid.gap) / grid.row);
        this.held.set({ id, places: this.sized(id, isWide, rows) });
      },
      drop: () => this.dropOnPhone(),
      cancel: () => this.held.set(null),
    });
  }

  /** A tap changes the width, and the height follows what is inside. */
  protected toggleWidth(id: string): void {
    this.saveOnPhone(this.sized(id, !this.isWide(id), 1));
  }

  protected sizeWithKeys(event: KeyboardEvent, id: string): void {
    const step = STEPS[event.key];
    const at = this.phoneHabits().findIndex((habit) => habit.id === id);
    const rows = this.phonePlaces()[at]?.rows;
    if (!step || rows === undefined) return;
    event.preventDefault();
    const isWide = step.column === 0 ? this.isWide(id) : !this.isWide(id);
    this.saveOnPhone(this.sized(id, isWide, step.column === 0 ? rows + step.row : 1));
  }

  private isWide(id: string): boolean {
    return this.phonePlaceOf(id)?.columns === COLUMNS;
  }

  private isOnRight(id: string): boolean {
    return (this.phonePlaceOf(id)?.column ?? 0) > 0;
  }

  private phonePlaceOf(id: string): Place | undefined {
    return this.phonePlaces()[this.phoneHabits().findIndex((habit) => habit.id === id)];
  }

  /** One that is no taller than it needs keeps following its content. */
  private sized(id: string, isWide: boolean, rows: number): Place[] {
    const at = this.phoneHabits().findIndex((habit) => habit.id === id);
    const isTaller = rows > (this.needed().get(id) ?? 1);
    const next = resizeOnPhone(this.phonePlaces(), at, { isWide, rows });
    return this.chosen(next).map((place, index) =>
      index === at ? { ...place, rows: isTaller ? rows : 1 } : place,
    );
  }

  /** With the heights that were chosen, and not the ones that the content makes of them. */
  private chosen(places: readonly Place[]): Place[] {
    const habits = this.phoneHabits();
    return places.map((place, at) => ({ ...place, rows: habits[at]?.place?.rows ?? 1 }));
  }

  private dropOnPhone(): void {
    const places = this.held()?.places;
    if (places) this.saveOnPhone(places);
    this.held.set(null);
  }

  protected startMove(down: PointerEvent, index: number, item: HTMLElement): void {
    if (this.isNarrow()) return;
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
    if (this.isNarrow()) this.moveOneOnPhone(index, step);
    else this.save(nudge(this.places(), index, step));
    this.focusOn(index, '.mover');
  }

  protected startResize(
    down: PointerEvent,
    index: number,
    item: HTMLElement,
    sides: readonly Side[],
  ): void {
    const grid = this.gridOf(item);
    const places = this.places();
    const start = places[index];
    if (down.button !== 0 || !grid || !start) return;
    down.preventDefault();
    const edges = {
      ...edgesOf(start),
      // What is inside can make it taller than the rows it takes.
      bottom: start.row + (item.offsetHeight + grid.gap) / grid.row,
    };
    const habits = this.measure(item);
    this.follow(down, index, (pointer) => {
      const columns = (pointer.pageX - down.pageX) / grid.column;
      const rows = (pointer.pageY - down.pageY) / grid.row;
      const to = sides.map((side) => {
        const by = side === 'left' || side === 'right' ? columns : rows;
        return [side, Math.round(edges[side] + by)];
      });
      return resize(places, habits, index, Object.fromEntries(to) as Partial<Edges>);
    });
  }

  protected resizeWithKeys(
    event: KeyboardEvent,
    index: number,
    item: HTMLElement,
    side: Side,
  ): void {
    const step = STEPS[event.key];
    const start = this.places()[index];
    if (!step || !start) return;
    const by = side === 'left' || side === 'right' ? step.column : step.row;
    if (by === 0) return;
    event.preventDefault();
    const to = { [side]: edgesOf(start)[side] + by };
    this.save(resize(this.places(), this.measure(item), index, to));
    this.focusOn(index, `.edge.${side}`);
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

  private moveOneOnPhone(index: number, step: Cell): void {
    const id = this.list()[index]?.tracker.id;
    const at = this.phoneHabits().findIndex((habit) => habit.id === id);
    this.saveOnPhone(this.chosen(nudgeOnPhone(this.phonePlaces(), at, step)));
  }

  private saveOnPhone(places: readonly Place[]): void {
    const found = this.phoneHabits().flatMap(({ id }, at): [string, Place][] => {
      const place = places[at];
      return place ? [[id, place]] : [];
    });
    void this.service.arrangeOnPhone(new Map(found));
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

  /** The habits with the rows that their content needs. */
  private measure(item: HTMLElement): { isLarge: boolean; minRows: number }[] {
    const grid = this.gridOf(item);
    return this.list().map(({ tracker, isLarge }) => {
      const card = item.parentElement?.querySelector<HTMLElement>(
        `[data-habit=${JSON.stringify(tracker.id)}] app-habit-card`,
      );
      if (!grid || !card) return { isLarge, minRows: 0 };
      // A card is as tall as its place, except for a moment here.
      card.style.height = 'auto';
      const minRows = Math.ceil((card.offsetHeight + grid.gap) / grid.row);
      card.style.height = '';
      return { isLarge, minRows };
    });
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

function edgesOf({ column, row, columns, rows }: Place): Edges {
  return { left: column, right: column + columns, top: row, bottom: row + rows };
}

function isSameMap(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): boolean {
  return a.size === b.size && [...a].every(([key, value]) => b.get(key) === value);
}
