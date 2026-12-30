import { Component, computed, input } from '@angular/core';
import { Balance, BALANCE_AREAS } from '../../domain/week-plan';

const RADIUS = 72;

/** The eight parts of life on one wheel. An area that isn't rated has a hollow dot in the middle. */
@Component({
  selector: 'app-balance-radar',
  templateUrl: './balance-radar.component.html',
  styleUrl: './balance-radar.component.css',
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
