import { Component, input } from '@angular/core';

/** One SVG draws the dot and today's ring, so pixel rounding can't move one without the other. */
@Component({
  selector: 'app-day-dot',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="-50 -50 100 100">
      @if (today()) {
        <circle class="ring" r="46" />
      }
      <circle
        class="dot"
        r="39"
        [class.done]="done()"
        [class.today]="today()"
        [class.future]="future()"
      />
    </svg>
  `,
  styleUrl: './day-dot.component.css',
})
export class DayDot {
  readonly done = input.required<boolean>();
  readonly today = input(false);
  readonly future = input(false);
}
