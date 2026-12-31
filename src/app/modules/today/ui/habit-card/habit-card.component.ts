import { Component, computed, inject, input } from '@angular/core';
import { TodayService } from '../../application/today.service';
import {
  amountOn,
  isKeptOn,
  keptDays,
  Tracker,
  weekProgress,
} from '@modules/trackers/domain/tracker';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { streakOf } from '@modules/trackers/domain/streak';
import { trackerDays } from '@modules/trackers/domain/tracker-days';
import { TrackerLog } from '@modules/trackers/ui/tracker-log/tracker-log.component';
import { addDays, daysBetween, startOfWeek } from '@shared/domain/local-date';
import { DayBox } from '@shared/ui/day-box/day-box.component';
import { countOf } from '@shared/ui/format';

/** A habit to log today: large with its week for the ones in focus, or small. */
@Component({
  selector: 'app-habit-card',
  imports: [DayBox, TrackerLog],
  host: { class: 'card wash', '[class.large]': 'large()', '[attr.data-tone]': 'tone()' },
  templateUrl: './habit-card.component.html',
  styleUrl: './habit-card.component.css',
})
export class HabitCard {
  readonly tracker = input.required<Tracker>();
  readonly large = input(false);

  private readonly tones = inject(TrackersService).tones;
  protected readonly tone = computed(() => this.tones().get(this.tracker().id));

  protected readonly today = inject(TodayService).today;
  protected readonly isKept = computed(() => isKeptOn(this.tracker(), this.today()));
  protected readonly streak = computed(() => streakOf(this.tracker(), this.today()));
  protected readonly streakText = computed(() => {
    const { current, unit } = this.streak();
    return current === 0 ? '' : countOf(current, unit);
  });

  protected readonly week = computed(() => {
    const monday = startOfWeek(this.today());
    const dates = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
    return trackerDays(this.tracker(), dates, this.today());
  });
  protected readonly progress = computed(() => weekProgress(this.tracker(), this.today()));

  /** How much of the amount is there, or `null` for a tick. */
  protected readonly percent = computed(() => {
    const { target } = this.tracker();
    if (target.kind === 'check') return null;
    const amount = amountOn(this.tracker(), this.today()) ?? 0;
    return target.amount === 0 ? 0 : Math.min(100, (amount / target.amount) * 100);
  });

  protected readonly last = computed(() => {
    const word = this.tracker().target.kind === 'atMost' ? 'kept' : 'done';
    const day = keptDays(this.tracker()).at(-1);
    if (day === undefined) return `Not ${word} yet`;
    const ago = daysBetween(day, this.today());
    if (ago === 0) return word === 'kept' ? 'Kept so far today' : 'Done today';
    return `Last ${word} ${ago === 1 ? 'yesterday' : `${ago} days ago`}`;
  });
}
