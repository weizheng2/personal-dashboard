import { Component, input, output, signal } from '@angular/core';
import { injectFocus } from '../inject-focus';

/** Asks once more, in place, before doing something that can't be undone. */
@Component({
  selector: 'app-confirm-button',
  host: { class: 'actions' },
  templateUrl: './confirm-button.component.html',
})
export class ConfirmButton {
  readonly label = input.required<string>();
  readonly question = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly confirmed = output();

  protected readonly asking = signal(false);
  private readonly focus = injectFocus();

  protected ask(): void {
    this.asking.set(true);
    this.focus('.keep');
  }

  protected close(): void {
    this.asking.set(false);
    this.focus('button');
  }

  protected confirm(): void {
    this.close();
    this.confirmed.emit();
  }
}
