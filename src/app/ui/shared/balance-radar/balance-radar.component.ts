import { Component, computed, input } from '@angular/core';
import { Balance, BALANCE_AREAS } from '@domain/week/week-plan';

const RADIUS = 72;

/** The eight parts of life on one wheel. An area that isn't rated has a hollow dot in the middle. */
@Component({
  selector: 'app-balance-radar',
  template: `
    <svg viewBox="-128 -100 256 200" role="img" [attr.aria-label]="description()">
      @for (ring of rings; track ring) {
        <circle class="ring" [attr.r]="ring" />
      }
      @for (spoke of spokes(); track spoke.area) {
        <line class="ring" [attr.x2]="spoke.endX" [attr.y2]="spoke.endY" />
      }
      <polygon [attr.points]="shape()" />
      @for (spoke of spokes(); track spoke.area) {
        <circle
          r="4"
          [class.unrated]="spoke.rating === 0"
          [attr.cx]="spoke.x"
          [attr.cy]="spoke.y"
        />
        <text
          [attr.x]="spoke.labelX"
          [attr.y]="spoke.labelY"
          [attr.text-anchor]="spoke.anchor"
          dominant-baseline="middle"
        >
          {{ spoke.area }}
        </text>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      max-width: 24rem;
      margin: 0 auto;
    }

    svg {
      display: block;
      width: 100%;
    }

    circle {
      fill: var(--accent);
    }

    .ring {
      fill: none;
      stroke: var(--line);
    }

    .unrated {
      fill: var(--card);
      stroke: var(--control);
    }

    polygon {
      fill: color-mix(in srgb, var(--accent) 28%, transparent);
      stroke: var(--accent);
      stroke-width: 2;
      stroke-linejoin: round;
    }

    text {
      fill: var(--ink);
      font-size: 0.75rem;
      text-transform: capitalize;
    }
  `,
})
export class BalanceRadar {
  readonly balance = input.required<Balance>();

  protected readonly rings = [RADIUS / 2, RADIUS];

  protected readonly spokes = computed(() =>
    BALANCE_AREAS.map((area, index) => {
      const angle = (index / BALANCE_AREAS.length) * 2 * Math.PI - Math.PI / 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const rating = this.balance()[area];
      const distance = (rating / 10) * RADIUS;
      return {
        area,
        rating,
        x: cos * distance,
        y: sin * distance,
        endX: cos * RADIUS,
        endY: sin * RADIUS,
        labelX: cos * (RADIUS + 12),
        labelY: sin * (RADIUS + 16),
        anchor: Math.abs(cos) < 0.1 ? 'middle' : cos > 0 ? 'start' : 'end',
      };
    }),
  );
  protected readonly shape = computed(() =>
    this.spokes()
      .filter((spoke) => spoke.rating > 0)
      .map((spoke) => `${spoke.x},${spoke.y}`)
      .join(' '),
  );
  protected readonly description = computed(() =>
    this.spokes()
      .map(({ area, rating }) => `${area} ${rating === 0 ? 'not rated' : `${rating} of 10`}`)
      .join(', '),
  );
}
