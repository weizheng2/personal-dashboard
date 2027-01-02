import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { isActive, Router, RouterLink } from '@angular/router';
import { injectFocus } from '@shared/ui/inject-focus';
import { themeIconOf } from '../theme-icon';
import { AccentPicker } from '../accent-picker/accent-picker.component';

/** The colours, the dark mode and Settings behind one button, in the bar at the bottom of a phone. */
@Component({
  selector: 'app-phone-menu',
  imports: [AccentPicker, RouterLink],
  host: { '(document:click)': 'closeOutside($event)', '(keydown.escape)': 'close()' },
  templateUrl: './phone-menu.component.html',
  styleUrl: './phone-menu.component.css',
})
export class PhoneMenu {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focus = injectFocus();

  /** Without readable data there is no look to change, only Settings. */
  readonly hasLook = input.required<boolean>();
  readonly isDark = input.required<boolean>();
  readonly themeSwitched = output();

  protected readonly isOpen = signal(false);
  protected readonly themeIcon = computed(() => themeIconOf(this.isDark()));
  protected readonly isOnSettings = isActive('/settings', inject(Router));

  protected closeOutside({ target }: Event): void {
    if (!this.element.nativeElement.contains(target as Node)) this.isOpen.set(false);
  }

  protected close(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.focus('button');
  }
}
