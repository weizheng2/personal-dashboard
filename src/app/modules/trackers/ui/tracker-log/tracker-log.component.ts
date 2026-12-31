import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { TrackersService } from '../../application/trackers.service';
import { TodayService } from '@modules/today/application/today.service';
import { amountOn, entryAmount, isKeptOn, Tracker } from '../../domain/tracker';
import { LocalDate } from '@shared/domain/local-date';
import { formatNearDay } from '@shared/ui/format';
import { describeAmount } from '../tracker-text';

/** Logs one day of a tracker: a button for yes or no, or an amount for each category. */
@Component({
  selector: 'app-tracker-log',
  templateUrl: './tracker-log.component.html',
  styleUrl: './tracker-log.component.css',
})
export class TrackerLog {
  protected readonly service = inject(TrackersService);
  private readonly today = inject(TodayService).today;

  readonly tracker = input.required<Tracker>();
  readonly day = input.required<LocalDate>();
  /** Says what a click adds, with one to add the whole minimum. */
  readonly large = input(false);

  protected readonly isKept = computed(() => isKeptOn(this.tracker(), this.day()));
  protected readonly dayName = computed(() => formatNearDay(this.day(), this.today()));
  protected readonly total = computed(() =>
    describeAmount(this.tracker().target, amountOn(this.tracker(), this.day())),
  );

  /** `null` for a tracker of ticks. */
  protected readonly measure = computed(() => {
    const { target, name } = this.tracker();
    if (target.kind === 'check') return null;
    const { step, unit, amount, kind } = target;
    const adds = this.large() && kind === 'atLeast' && amount > step ? [step, amount] : [step];
    return {
      step,
      less: `${step} ${unit} less, ${name}`,
      adds: adds.map((add) => ({
        amount: add,
        text: this.large() ? `+${add}` : '+',
        label: `${add} ${unit} more, ${name}`,
      })),
      label: `${name}, ${unit}`,
    };
  });

  protected readonly categories = computed(() => this.tracker().categories);
  private readonly shown = computed(() => `${this.tracker().id} ${this.day()}`);
  /** Starts with the one logged that day, and stays as chosen while amounts change. */
  protected readonly category = linkedSignal<string, string | null>({
    source: this.shown,
    computation: () =>
      untracked(() => {
        const entry = this.tracker().entries.find(({ date }) => date === this.day());
        return entry ? entry.categoryId : (this.categories()[0]?.id ?? null);
      }),
  });
  protected readonly amount = computed(() =>
    entryAmount(this.tracker(), this.day(), this.category()),
  );

  protected toggle(): void {
    void this.service.toggle(this.tracker().id, this.day());
  }

  protected set(value: string): void {
    const amount = value === '' ? null : Number(value);
    void this.service.setAmount(this.tracker().id, this.day(), this.category(), amount);
  }
}
