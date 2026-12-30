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
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
      border-radius: 20%;
      background: var(--box);
    }

    :host(.done) {
      background: var(--accent);
    }

    :host(.today) {
      border: 1.5px solid var(--ink);
    }

    :host(.future) {
      border: 1px solid var(--line);
      background: none;
    }
  `,
})
export class DayBox {
  readonly done = input.required<boolean>();
  readonly today = input(false);
  readonly future = input(false);
}
