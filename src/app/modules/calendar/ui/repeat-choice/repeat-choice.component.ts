import { Component, computed, input, output } from '@angular/core';
import { Scope } from '../../domain/calendar-event';
import { injectFocus } from '@shared/ui/inject-focus';

export type RepeatQuestion = 'change' | 'delete';

/** Asks which days of a repeating event to change or delete. */
@Component({
  selector: 'app-repeat-choice',
  host: { class: 'actions' },
  templateUrl: './repeat-choice.component.html',
  styleUrl: './repeat-choice.component.css',
})
export class RepeatChoice {
  readonly question = input.required<RepeatQuestion>();
  readonly chosen = output<Scope>();
  readonly cancelled = output();

  protected readonly isDelete = computed(() => this.question() === 'delete');
  protected readonly scopes: readonly { readonly value: Scope; readonly label: string }[] = [
    { value: 'this', label: 'This' },
    { value: 'following', label: 'This and later' },
    { value: 'all', label: 'All' },
  ];

  constructor() {
    injectFocus()('.keep');
  }

  /** The question may open under the pointer, so the rest of a double click doesn't count. */
  protected choose(click: MouseEvent, scope: Scope): void {
    if (click.detail <= 1) this.chosen.emit(scope);
  }
}
