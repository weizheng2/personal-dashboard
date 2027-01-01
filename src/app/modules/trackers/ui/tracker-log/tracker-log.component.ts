import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { TrackersService } from '../../application/trackers.service';
import { TodayService } from '@modules/today/application/today.service';
import { amountOn, entryAmount, isKeptOn, Tracker } from '../../domain/tracker';
import { LocalDate } from '@shared/domain/local-date';
import { formatNearDay } from '@shared/ui/format';
import { describeAmount, describeTotal, parseMinutes, shortAmount } from '../tracker-text';

/** What a click adds on a large card. */
const MINUTES = [5, 10, 30];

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
  /** Says what a click adds, with more than one amount to choose from. */
  readonly large = input(false);

  protected readonly isKept = computed(() => isKeptOn(this.tracker(), this.day()));
  protected readonly isToday = computed(() => this.day() === this.today());
  protected readonly dayName = computed(() => formatNearDay(this.day(), this.today()));
  protected readonly total = computed(() =>
    describeAmount(this.tracker().target, amountOn(this.tracker(), this.day())),
  );

  /** `null` for a tracker of ticks. */
  protected readonly measure = computed(() => {
    const { target, name } = this.tracker();
    if (target.kind === 'check') return null;
    const { unit, amount, kind } = target;
    const isMinutes = unit === 'min';
    const adds =
      this.large() && isMinutes
        ? MINUTES
        : this.large() && kind === 'atLeast' && amount > target.step
          ? [target.step, amount]
          : [target.step];
    const step = adds[0] ?? target.step;
    return {
      unit,
      isMinutes,
      isTime: isMinutes || unit === 'hours',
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

  private readonly shown = computed(() => `${this.tracker().id} ${this.day()}`);
  /** Starts with the one logged that day, and stays as chosen while amounts change. */
  protected readonly category = linkedSignal<string, string | null>({
    source: this.shown,
    computation: () =>
      untracked(() => {
        const entry = this.tracker().entries.find(({ date }) => date === this.day());
        return entry ? entry.categoryId : (this.tracker().categories[0]?.id ?? null);
      }),
  });
  /** Empty for a habit without categories. */
  protected readonly categories = computed((): { id: string | null; name: string }[] => {
    const { categories } = this.tracker();
    return categories.length === 0 ? [] : [...categories, { id: null, name: 'Other' }];
  });
  /** "Maths 30 min, Art 10 min", for what was logged that day. */
  protected readonly split = computed(() =>
    this.categories()
      .flatMap(({ id, name }) => {
        const amount = entryAmount(this.tracker(), this.day(), id);
        return amount === null
          ? []
          : [`${name} ${describeTotal(amount, this.measure()?.unit ?? '')}`];
      })
      .join(', '),
  );
  protected readonly amount = computed(() =>
    this.textOf(entryAmount(this.tracker(), this.day(), this.category())),
  );

  protected toggle(): void {
    void this.service.toggle(this.tracker().id, this.day());
  }

  /** Returns what the field should say, which stays as it was when it can't be read. */
  protected set(value: string): string {
    const isEmpty = value.trim() === '';
    const amount = this.measure()?.isMinutes ? parseMinutes(value) : Number(value);
    if (!isEmpty && amount === null) return this.amount();
    const next = isEmpty ? null : amount;
    void this.service.setAmount(this.tracker().id, this.day(), this.category(), next);
    return this.textOf(next);
  }

  private textOf(amount: number | null): string {
    return amount === null ? '' : shortAmount(amount, this.measure()?.unit ?? '');
  }
}
