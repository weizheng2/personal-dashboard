import { afterNextRender, ElementRef, inject, Injector } from '@angular/core';

/** Moves focus inside this component once the change that replaced a control is on screen. */
export function injectFocus(): (selector: string) => void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  return (selector) => {
    afterNextRender(() => element.querySelector<HTMLElement>(selector)?.focus(), { injector });
  };
}
