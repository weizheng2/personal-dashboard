import { Component, computed, inject, input } from '@angular/core';
import { TrackersService } from '../../application/trackers.service';
import { TodayService } from '@modules/today/application/today.service';
import { amountOn, isKeptOn, Tracker } from '../../domain/tracker';
import { LocalDate } from '@shared/domain/local-date';
import { formatNearDay } from '@shared/ui/format';
import { describeAmount, parseMinutes, shortAmount } from '../tracker-text';

/** Logs one day of a tracker: a button for yes or no, or an amount. */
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
  /** Has room to say what a click adds. */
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
    const { unit, steps } = target;
    const isMinutes = unit === 'min';
    const step = steps[0] ?? 1;
    const hasMany = steps.length > 1;
    return {
      unit,
      isMinutes,
      isTime: isMinutes || unit === 'hours',
      step,
      less: `${step} ${unit} less, ${name}`,
      hasMany,
      adds: steps.map((add) => ({
        amount: add,
        /** Empty for a plus sign. */
        text: this.large() || hasMany ? `+${add}` : '',
        label: `${add} ${unit} more, ${name}`,
      })),
      label: `${name}, ${unit}`,
    };
  });

  protected readonly amount = computed(() => this.textOf(amountOn(this.tracker(), this.day())));

  protected toggle(): void {
    void this.service.toggle(this.tracker().id, this.day());
  }

  /** Returns what the field should say, which stays as it was when it can't be read. */
  protected set(value: string): string {
    const isEmpty = value.trim() === '';
    const amount = this.measure()?.isMinutes ? parseMinutes(value) : Number(value);
    if (!isEmpty && amount === null) return this.amount();
    const next = isEmpty ? null : amount;
    void this.service.setAmount(this.tracker().id, this.day(), next);
    return this.textOf(next);
  }

  private textOf(amount: number | null): string {
    return amount === null ? '' : shortAmount(amount, this.measure()?.unit ?? '');
  }
}
