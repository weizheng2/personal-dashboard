import { Component, ElementRef, inject, signal } from '@angular/core';
import { injectFocus } from '@shared/ui/inject-focus';
import { AccentPicker } from '../accent-picker/accent-picker.component';

/** The colours behind a button. It stays open after a choice, so that several can be tried. */
@Component({
  selector: 'app-accent-menu',
  imports: [AccentPicker],
  host: { '(document:click)': 'closeOutside($event)', '(keydown.escape)': 'close()' },
  templateUrl: './accent-menu.component.html',
  styleUrl: './accent-menu.component.css',
})
export class AccentMenu {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focus = injectFocus();

  protected readonly isOpen = signal(false);

  protected closeOutside({ target }: Event): void {
    if (!this.element.nativeElement.contains(target as Node)) this.isOpen.set(false);
  }

  protected close(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.focus('button');
  }
}
