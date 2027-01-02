import { Component, computed, input, model } from '@angular/core';
import { LocalDate } from '@shared/domain/local-date';
import { formatShortDate } from '@shared/ui/format';
import { areaPath, linePath } from '@shared/ui/line-path';

export interface ChartLine {
  /** One for each date, `null` where the line breaks. */
  readonly values: readonly (number | null)[];
  /** The `data-tone` of the line, or the accent when left out. */
  readonly tone?: number | string;
  readonly look?: 'area' | 'dashed' | 'faded' | 'strong';
}

/** Gives the gradient of each chart an id of its own. */
let charts = 0;

/** Lines over days or weeks. Pointing at one, or the arrow keys, tell what it was. */
@Component({
  selector: 'app-line-chart',
  templateUrl: './line-chart.component.html',
  styleUrl: './line-chart.component.css',
})
export class LineChart {
  readonly label = input.required<string>();
  readonly dates = input.required<readonly LocalDate[]>();
  readonly lines = input.required<readonly ChartLine[]>();
  /** What to say about each date. */
  readonly texts = input.required<readonly string[]>();
  /** What to say when no date is pointed at. */
  readonly idle = input('');
  /** The top of the scale, or the highest value when left out. */
  readonly max = input<number | null>(null);
  readonly target = input<number | null>(null);
  /** The place of the date that is pointed at. */
  readonly pointed = model<number | null>(null);

  protected readonly gradient = `chart-area-${charts++}`;

  protected readonly top = computed(() => {
    const values = this.lines().flatMap((line) => line.values.filter((value) => value !== null));
    return this.max() ?? roundUp(Math.max(this.target() ?? 0, ...values));
  });
  protected readonly scale = computed(() => [this.top(), this.top() / 2, 0]);
  protected readonly view = computed(() => `0 0 ${this.dates().length} 100`);
  protected readonly grid = computed(() => {
    const width = this.dates().length;
    return `M0 0H${width}M0 50H${width}M0 100H${width}`;
  });
  protected readonly targetHeight = computed(() => {
    const target = this.target();
    return target === null ? null : 100 - (target / this.top()) * 100;
  });

  protected readonly shapes = computed(() =>
    this.lines().map(({ values, tone, look }) => {
      const heights = values.map((value) => (value === null ? null : (value / this.top()) * 100));
      return {
        tone: tone ?? null,
        look: look ?? '',
        line: linePath(heights),
        area: look === 'area' ? areaPath(heights) : null,
      };
    }),
  );

  protected readonly ends = computed(() => {
    const dates = this.dates();
    return [dates[0], dates[Math.floor(dates.length / 2)], dates.at(-1)].map((date) =>
      date ? formatShortDate(date) : '',
    );
  });
  protected readonly shown = computed(() => {
    const index = this.pointed();
    return index === null ? this.idle() : (this.texts()[index] ?? '');
  });
  protected readonly guide = computed(() => {
    const index = this.pointed();
    return index === null ? null : ((index + 0.5) / this.dates().length) * 100;
  });

  protected point(event: PointerEvent): void {
    const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.pointed.set(
      this.clamp(Math.floor(((event.clientX - left) / width) * this.dates().length)),
    );
  }

  protected step(event: KeyboardEvent): void {
    const last = this.dates().length - 1;
    const index = this.pointed() ?? last + 1;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.pointed.set(this.clamp(next));
  }

  private clamp(index: number): number {
    return Math.max(0, Math.min(this.dates().length - 1, index));
  }
}

/** To 1, 2, 4, 6, 8 or 10 times a power of ten, so that half of it is easy to read too. */
function roundUp(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 4, 6, 8, 10].find((step) => step * power >= value) ?? 10) * power;
}
