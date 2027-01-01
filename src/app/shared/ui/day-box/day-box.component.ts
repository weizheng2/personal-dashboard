import { Component, input } from '@angular/core';

/** One day as a small box, stronger the better it went. */
@Component({
  selector: 'app-day-box',
  host: {
    'aria-hidden': 'true',
    '[attr.data-level]': 'level()',
    '[class.today]': 'today()',
    '[class.future]': 'future()',
  },
  template: '',
  styleUrl: './day-box.component.css',
})
export class DayBox {
  /** From 0 for nothing to 4. */
  readonly level = input.required<number>();
  readonly today = input(false);
  readonly future = input(false);
}
