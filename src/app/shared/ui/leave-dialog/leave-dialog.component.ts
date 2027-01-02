import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { UnsavedChanges } from '../unsaved/unsaved-changes';

/** Asks before a page with something unsaved is left. */
@Component({
  selector: 'app-leave-dialog',
  templateUrl: './leave-dialog.component.html',
  styleUrl: './leave-dialog.component.css',
})
export class LeaveDialog {
  protected readonly changes = inject(UnsavedChanges);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (!this.changes.isAsking()) {
        if (dialog.open) dialog.close();
      } else if (!dialog.open) {
        dialog.showModal();
      }
    });
  }
}
