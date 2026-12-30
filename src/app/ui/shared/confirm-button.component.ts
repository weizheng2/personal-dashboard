import { Component, input, output, signal } from '@angular/core';

/** Asks once more, in place, before doing something that can't be undone. */
@Component({
  selector: 'app-confirm-button',
  host: { class: 'actions' },
  template: `
    @if (asking()) {
      <span role="alert">{{ question() }}</span>
      <button type="button" class="button danger" (click)="confirm()">{{ confirmLabel() }}</button>
      <button type="button" class="button" (click)="asking.set(false)">Keep</button>
    } @else {
      <button type="button" class="button" (click)="asking.set(true)">{{ label() }}</button>
    }
  `,
})
export class ConfirmButton {
  readonly label = input.required<string>();
  readonly question = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly confirmed = output();

  protected readonly asking = signal(false);

  protected confirm(): void {
    this.asking.set(false);
    this.confirmed.emit();
  }
}
