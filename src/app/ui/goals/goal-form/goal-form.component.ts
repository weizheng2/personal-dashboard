import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { GoalDraft } from '@application/goals/goals.service';
import { isLocalDate } from '@domain/dates/local-date';
import { Goal, GOAL_PICTURES, GoalPicture } from '@domain/goals/goal';
import { GoalPictureView } from '@ui/shared/goal-picture/goal-picture.component';
import { injectFocus } from '@ui/shared/inject-focus';

@Component({
  selector: 'app-goal-form',
  imports: [GoalPictureView],
  templateUrl: './goal-form.component.html',
  styleUrl: './goal-form.component.css',
})
export class GoalForm {
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly goal = input<Goal | null>(null);
  readonly saved = output<GoalDraft>();
  readonly cancelled = output();

  protected readonly pictures = GOAL_PICTURES;

  protected readonly title = linkedSignal(() => this.goal()?.title ?? '');
  protected readonly note = linkedSignal(() => this.goal()?.note ?? '');
  protected readonly picture = linkedSignal<GoalPicture>(() => this.goal()?.picture ?? 'peak');
  protected readonly due = linkedSignal(() => this.goal()?.due ?? null);
  protected readonly steps = linkedSignal<GoalDraft['steps']>(
    () => this.goal()?.steps ?? [{ title: '', done: false }],
  );

  constructor() {
    injectFocus()('input');
  }

  protected setDue(value: string): void {
    this.due.set(isLocalDate(value) ? value : null);
  }

  protected renameStep(index: number, title: string): void {
    this.steps.update((steps) =>
      steps.map((step, position) => (position === index ? { ...step, title } : step)),
    );
  }

  protected removeStep(index: number): void {
    this.steps.update((steps) => steps.filter((_, position) => position !== index));
  }

  protected addStep(): void {
    this.steps.update((steps) => [...steps, { title: '', done: false }]);
    afterNextRender(
      () => {
        const inputs = this.element.nativeElement.querySelectorAll<HTMLInputElement>('.step input');
        inputs[inputs.length - 1]?.focus();
      },
      { injector: this.injector },
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (!this.title().trim()) return;
    this.saved.emit({
      title: this.title(),
      note: this.note(),
      picture: this.picture(),
      due: this.due(),
      steps: this.steps(),
    });
  }
}
