import { booleanAttribute, Component, input, model, output } from '@angular/core';
import { injectFocus } from '../inject-focus';

/** Asks once more, in place, before doing something that can't be undone. */
@Component({
  selector: 'app-confirm-button',
  host: { class: 'actions' },
  templateUrl: './confirm-button.component.html',
})
export class ConfirmButton {
  readonly label = input.required<string>();
  /** Shows a red bin instead of the label. */
  readonly bin = input(false, { transform: booleanAttribute });
  readonly question = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly confirmed = output();

  /** Lets the page make room for the question. */
  readonly asking = model(false);
  private readonly focus = injectFocus();

  protected ask(): void {
    this.asking.set(true);
    this.focus('.keep');
  }

  protected close(): void {
    this.asking.set(false);
    this.focus('button');
  }

  /** The question may open under the pointer, so the rest of a double click doesn't count. */
  protected confirm(click: MouseEvent): void {
    if (click.detail > 1) return;
    this.close();
    this.confirmed.emit();
  }
}
