import { Injectable, signal } from '@angular/core';

/** Knows which forms have something that isn't saved, and asks before it is lost. */
@Injectable({ providedIn: 'root' })
export class UnsavedChanges {
  private readonly forms = new Set<object>();
  private answer: ((isLeaving: boolean) => void) | null = null;

  private readonly question = signal(false);
  readonly isAsking = this.question.asReadonly();

  add(form: object): void {
    this.forms.add(form);
  }

  remove(form: object): void {
    this.forms.delete(form);
  }

  /** Whether the form can be left, which needs an answer when something isn't saved. */
  canLeave(): boolean | Promise<boolean> {
    if (this.forms.size === 0) return true;
    // Going back again while the question is open asks it anew.
    this.answer?.(false);
    this.question.set(true);
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** Opens something else on the page in place of a form, once that is fine. */
  leaveFor(open: () => void): void {
    const answer = this.canLeave();
    if (answer === true) open();
    else void Promise.resolve(answer).then((isLeaving) => isLeaving && open());
  }

  reply(isLeaving: boolean): void {
    this.question.set(false);
    this.answer?.(isLeaving);
    this.answer = null;
  }
}
