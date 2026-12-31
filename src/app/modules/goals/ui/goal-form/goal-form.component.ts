import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { GoalDraft } from '../../application/goals.service';
import { isLocalDate } from '@shared/domain/local-date';
import {
  Goal,
  GOAL_PICTURES,
  GoalPicture,
  GoalStep,
  linkedTrackers,
  MeasureKind,
  sharedUnit,
} from '../../domain/goal';
import { TodayService } from '@modules/today/application/today.service';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { MAX_AMOUNT } from '@modules/trackers/domain/tracker';
import { describeTotal } from '@modules/trackers/ui/tracker-text';
import { GoalPictureView } from '../goal-picture/goal-picture.component';
import { injectFocus } from '@shared/ui/inject-focus';

type StepDraft = Omit<GoalStep, 'id'> & { readonly id?: string };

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
  protected readonly maxAmount = MAX_AMOUNT;
  protected readonly trackers = inject(TrackersService).trackers;
  private readonly today = inject(TodayService).today;
  protected readonly kinds: readonly { readonly value: MeasureKind; readonly label: string }[] = [
    { value: 'steps', label: 'By its steps' },
    { value: 'habits', label: 'By adding up habits' },
    { value: 'once', label: 'One thing to do' },
  ];

  protected readonly title = linkedSignal(() => this.goal()?.title ?? '');
  protected readonly note = linkedSignal(() => this.goal()?.note ?? '');
  protected readonly picture = linkedSignal<GoalPicture>(() => this.goal()?.picture ?? 'peak');
  protected readonly due = linkedSignal(() => this.goal()?.due ?? null);

  private readonly measure = computed(() => this.goal()?.measure);
  protected readonly kind = linkedSignal<MeasureKind>(() => this.measure()?.kind ?? 'steps');
  protected readonly steps = linkedSignal<readonly StepDraft[]>(() => {
    const measure = this.measure();
    return measure?.kind === 'steps' ? measure.steps : [{ title: '', done: false }];
  });

  private readonly habits = computed(() => {
    const measure = this.measure();
    return measure?.kind === 'habits' ? measure : null;
  });
  protected readonly trackerIds = linkedSignal<readonly string[]>(
    () => this.habits()?.trackerIds ?? [],
  );
  protected readonly amount = linkedSignal(() => this.habits()?.amount ?? 0);
  protected readonly from = linkedSignal(() => this.habits()?.from ?? this.today());
  private readonly unit = computed(() =>
    sharedUnit(linkedTrackers(this.trackerIds(), this.trackers())),
  );
  protected readonly amountLabel = computed(() => `Total, in ${this.unit() ?? 'days kept'}`);
  /** Minutes in hours, which are easier to picture. */
  protected readonly amountHint = computed(() =>
    this.unit() === 'min' && this.amount() >= 60 ? describeTotal(this.amount(), 'min') : '',
  );

  constructor() {
    injectFocus()('input');
  }

  protected setDue(value: string): void {
    this.due.set(isLocalDate(value) ? value : null);
  }

  protected setFrom(value: string): void {
    if (isLocalDate(value)) this.from.set(value);
  }

  protected toggleTracker(id: string): void {
    this.trackerIds.update((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );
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
    const measure = this.measureDraft();
    if (!this.title().trim() || !measure) return;
    this.saved.emit({
      title: this.title(),
      note: this.note(),
      picture: this.picture(),
      due: this.due(),
      measure,
    });
  }

  private measureDraft(): GoalDraft['measure'] | null {
    const kind = this.kind();
    if (kind === 'steps') return { kind, steps: this.steps() };
    if (kind === 'once') {
      const measure = this.measure();
      return { kind, done: measure?.kind === 'once' && measure.done };
    }
    const trackerIds = this.trackerIds();
    if (trackerIds.length === 0 || this.amount() <= 0) return null;
    return { kind, trackerIds, amount: this.amount(), from: this.from() };
  }
}
