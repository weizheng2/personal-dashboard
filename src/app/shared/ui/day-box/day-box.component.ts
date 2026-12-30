import { Component, input } from '@angular/core';

/** One day as a small box, filled when it is done. */
@Component({
  selector: 'app-day-box',
  host: {
    'aria-hidden': 'true',
    '[class.done]': 'done()',
    '[class.today]': 'today()',
    '[class.future]': 'future()',
  },
  template: '',
  styleUrl: './day-box.component.css',
})
export class DayBox {
  readonly done = input.required<boolean>();
  readonly today = input(false);
  readonly future = input(false);
}
