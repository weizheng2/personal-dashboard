import { Component, computed, input } from '@angular/core';
import { Year } from '@domain/year/year';

/** Half the width and height of one day's tile. */
const TILE = { x: 13, y: 6.5 };
const GAP = 0.84;
const TALLEST = 72;
const MARGIN = 4;

/** The year seen from above: one row for each month, and a tower for each day by how many things got done. */
@Component({
  selector: 'app-skyline',
  template: `
    <svg [attr.viewBox]="viewBox" aria-hidden="true">
      @for (tower of towers(); track tower.date) {
        @if (tower.left) {
          <path class="left" [attr.d]="tower.left" />
          <path class="right" [attr.d]="tower.right" />
        }
        <path [class]="tower.kind" [attr.d]="tower.top" />
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }

    .roof {
      fill: color-mix(in oklab, var(--accent-base) 78%, #fff);
    }

    .left {
      fill: var(--accent-base);
    }

    .right {
      fill: color-mix(in oklab, var(--accent-base) 58%, #0d1626);
    }

    .empty {
      fill: var(--soft);
    }

    .future {
      fill: none;
      stroke: var(--line);
    }

    .now {
      fill: var(--ink);
    }
  `,
})
export class Skyline {
  readonly year = input.required<Year>();

  // 31 days across and 12 months deep, seen at an angle.
  protected readonly viewBox = [
    -12 * TILE.x - MARGIN,
    -TALLEST - TILE.y - MARGIN,
    43 * TILE.x + 2 * MARGIN,
    43 * TILE.y + TALLEST + TILE.y + 2 * MARGIN,
  ].join(' ');

  private readonly busiest = computed(() =>
    Math.max(1, ...this.year().months.flatMap((days) => days.map((day) => day.done))),
  );

  protected readonly towers = computed(() =>
    this.year().months.flatMap((days, month) =>
      days.map((day, index) => {
        const x = (index - month) * TILE.x;
        const ground = (index + month + 1) * TILE.y;
        const height = (day.done / this.busiest()) * TALLEST;
        const y = ground - height;
        const [w, h] = [TILE.x * GAP, TILE.y * GAP];
        return {
          date: day.date,
          kind: day.isToday ? 'now' : day.isFuture ? 'future' : day.done > 0 ? 'roof' : 'empty',
          top: `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`,
          left: height > 0 ? `M${x - w} ${y}L${x} ${y + h}V${ground + h}L${x - w} ${ground}Z` : '',
          right: `M${x + w} ${y}L${x} ${y + h}V${ground + h}L${x + w} ${ground}Z`,
        };
      }),
    ),
  );
}
