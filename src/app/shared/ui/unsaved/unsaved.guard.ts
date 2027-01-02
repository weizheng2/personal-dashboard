import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { UnsavedChanges } from './unsaved-changes';

/** From the week to the month is still the same page, which keeps its forms. */
export const unsavedGuard: CanDeactivateFn<unknown> = (_, __, current, next) =>
  pageOf(current.url) === pageOf(next.url) || inject(UnsavedChanges).canLeave();

function pageOf(url: string): string | undefined {
  return url.split(/[/?#]/)[1];
}
