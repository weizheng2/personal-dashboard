import { afterNextRender, ElementRef, inject, Injector } from '@angular/core';

/**
 * Moves focus inside this component once the change that replaced a control is on screen.
 * With several selectors, the first one that can take focus wins, so a hidden control is
 * passed over.
 */
export function injectFocus(): (...selectors: string[]) => void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  return (...selectors) => {
    afterNextRender(
      () => {
        for (const selector of selectors) {
          const target = element.querySelector<HTMLElement>(selector);
          target?.focus();
          if (target && document.activeElement === target) return;
        }
      },
      { injector },
    );
  };
}
