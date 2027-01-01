import { Component, computed, inject, input } from '@angular/core';
import { TodayService } from '../../application/today.service';
import { amountOn, Tracker, weekProgress } from '@modules/trackers/domain/tracker';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { streakOf } from '@modules/trackers/domain/streak';
import { trackerDays } from '@modules/trackers/domain/tracker-days';
import { TrackerLog } from '@modules/trackers/ui/tracker-log/tracker-log.component';
import { addDays, startOfWeek } from '@shared/domain/local-date';
import { DayBox } from '@shared/ui/day-box/day-box.component';
import { StreakMark } from '../streak-mark/streak-mark.component';

/** A habit to log today: large with its week for the ones in focus, or small. */
@Component({
  selector: 'app-habit-card',
  imports: [DayBox, StreakMark, TrackerLog],
  host: {
    class: 'card wash',
    '[class.large]': 'large()',
    '[class.many]': 'hasManyAmounts()',
    '[attr.data-tone]': 'tone()',
  },
  templateUrl: './habit-card.component.html',
  styleUrl: './habit-card.component.css',
})
export class HabitCard {
  readonly tracker = input.required<Tracker>();
  readonly large = input(false);

  private readonly tones = inject(TrackersService).tones;
  protected readonly tone = computed(() => this.tones().get(this.tracker().id));

  protected readonly today = inject(TodayService).today;
  protected readonly streak = computed(() => streakOf(this.tracker(), this.today()));
  protected readonly week = computed(() => {
    const monday = startOfWeek(this.today());
    const dates = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
    return trackerDays(this.tracker(), dates, this.today());
  });
  protected readonly progress = computed(() => weekProgress(this.tracker(), this.today()));

  /** What a click can add needs more room then. */
  protected readonly hasManyAmounts = computed(() => {
    const { target } = this.tracker();
    return target.kind !== 'check' && target.steps.length > 1;
  });

  /** How much of the amount is there, or `null` for a tick. */
  protected readonly percent = computed(() => {
    const { target } = this.tracker();
    if (target.kind === 'check') return null;
    const amount = amountOn(this.tracker(), this.today()) ?? 0;
    return target.amount === 0 ? 0 : Math.min(100, (amount / target.amount) * 100);
  });
}
