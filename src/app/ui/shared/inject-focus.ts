import { afterNextRender, ElementRef, inject, Injector } from '@angular/core';

/**
 * Moves focus inside this component once the change that replaced a control is on screen.
 * With several selectors, the first one that finds something wins.
 */
export function injectFocus(): (...selectors: string[]) => void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  return (...selectors) => {
    afterNextRender(
      () => {
        const found = selectors.map((selector) => element.querySelector<HTMLElement>(selector));
        found.find((target) => target !== null)?.focus();
      },
      { injector },
    );
  };
}
