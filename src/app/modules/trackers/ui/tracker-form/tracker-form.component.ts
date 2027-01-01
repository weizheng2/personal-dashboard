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
import { TrackerDraft } from '../../application/trackers.service';
import {
  MAX_AMOUNT,
  MAX_STEPS,
  Status,
  Target,
  TargetKind,
  Tracker,
  weeklyTarget,
} from '../../domain/tracker';
import { injectFocus } from '@shared/ui/inject-focus';
import { describeTimes } from '../tracker-text';

const KINDS: readonly { readonly value: TargetKind; readonly label: string }[] = [
  { value: 'check', label: 'Yes or no' },
  { value: 'atLeast', label: 'At least an amount' },
  { value: 'atMost', label: 'At most an amount' },
];

@Component({
  selector: 'app-tracker-form',
  templateUrl: './tracker-form.component.html',
  styleUrl: './tracker-form.component.css',
})
export class TrackerForm {
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly tracker = input<Tracker | null>(null);
  readonly saved = output<TrackerDraft>();
  readonly cancelled = output();

  protected readonly maxAmount = MAX_AMOUNT;
  protected readonly times = [7, 6, 5, 4, 3, 2, 1].map((value) => ({
    value,
    label: describeTimes(value),
  }));
  protected readonly statuses: readonly { readonly value: Status; readonly label: string }[] = [
    { value: 'focus', label: 'In focus' },
    { value: 'active', label: 'Yes' },
    { value: 'paused', label: 'No, pause it' },
  ];

  private readonly measured = computed(() => {
    const target = this.tracker()?.target;
    return target && target.kind !== 'check' ? target : null;
  });

  protected readonly name = linkedSignal(() => this.tracker()?.name ?? '');
  protected readonly why = linkedSignal(() => this.tracker()?.why ?? '');
  protected readonly kind = linkedSignal<TargetKind>(() => this.tracker()?.target.kind ?? 'check');
  protected readonly amount = linkedSignal(() => this.measured()?.amount ?? 30);
  protected readonly unit = linkedSignal(() => this.measured()?.unit ?? 'min');
  /** An empty field is 0. */
  protected readonly steps = linkedSignal<readonly number[]>(() => this.measured()?.steps ?? [5]);
  protected readonly maxSteps = MAX_STEPS;
  protected readonly status = linkedSignal<Status>(() => this.tracker()?.status ?? 'active');
  protected readonly timesPerWeek = linkedSignal(() => {
    const tracker = this.tracker();
    return tracker ? weeklyTarget(tracker.schedule) : 7;
  });
  protected readonly categories = linkedSignal<TrackerDraft['categories']>(
    () => this.tracker()?.categories ?? [],
  );

  /** What was logged as ticks can't become amounts, or the other way round. */
  protected readonly kinds = computed(() => {
    const tracker = this.tracker();
    if (!tracker || tracker.entries.length === 0) return KINDS;
    return KINDS.filter(({ value }) => (value === 'check') === (tracker.target.kind === 'check'));
  });

  constructor() {
    injectFocus()('input');
  }

  protected setStep(index: number, amount: number): void {
    this.steps.update((steps) => steps.map((step, at) => (at === index ? amount : step)));
  }

  protected addStep(): void {
    this.steps.update((steps) => [...steps, 0]);
    this.focusLast('.amount input');
  }

  protected removeStep(index: number): void {
    this.steps.update((steps) => steps.filter((_, at) => at !== index));
    this.focusLast('.amount input');
  }

  protected renameCategory(index: number, name: string): void {
    this.categories.update((categories) =>
      categories.map((category, position) =>
        position === index ? { ...category, name } : category,
      ),
    );
  }

  protected removeCategory(index: number): void {
    this.categories.update((categories) => categories.filter((_, position) => position !== index));
  }

  protected addCategory(): void {
    this.categories.update((categories) => [...categories, { name: '' }]);
    this.focusLast('.category input');
  }

  private focusLast(selector: string): void {
    afterNextRender(
      () => {
        const inputs = this.element.nativeElement.querySelectorAll<HTMLInputElement>(selector);
        inputs[inputs.length - 1]?.focus();
      },
      { injector: this.injector },
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const target = this.target();
    if (!this.name().trim() || !target) return;
    this.saved.emit({
      name: this.name(),
      why: this.why(),
      target,
      status: this.status(),
      timesPerWeek: this.timesPerWeek(),
      categories: this.categories(),
    });
  }

  private target(): Target | null {
    const [kind, amount] = [this.kind(), this.amount()];
    if (kind === 'check') return { kind };
    const unit = this.unit().trim();
    const steps = [...new Set(this.steps())].filter((step) => step > 0).sort((a, b) => a - b);
    const isValid =
      unit !== '' && steps.length > 0 && (kind === 'atMost' ? amount >= 0 : amount > 0);
    return isValid ? { kind, amount, unit, steps } : null;
  }
}
