import { DestroyRef, Directive, inject } from '@angular/core';
import { UnsavedChanges } from './unsaved-changes';

/** A form that can't be left without a question once something in it has changed. */
@Directive({
  selector: 'form[appUnsaved]',
  exportAs: 'appUnsaved',
  host: {
    '(input)': 'mark()',
    '(change)': 'mark()',
    '(window:beforeunload)': 'warn($event)',
  },
})
export class Unsaved {
  private readonly changes = inject(UnsavedChanges);
  private isChanged = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.changes.remove(this));
  }

  /** For a change that no field tells about, such as removing one. */
  mark(): void {
    this.isChanged = true;
    this.changes.add(this);
  }

  /** The browser asks in its own words when the tab is closed or reloaded. */
  protected warn(event: Event): void {
    if (this.isChanged) event.preventDefault();
  }
}
