import { Component, computed, DOCUMENT, inject, input, linkedSignal, output } from '@angular/core';
import { DayLogService } from '../../application/day-log.service';
import { MAX_RECAP, MAX_SCORE, MIN_SCORE, toScore } from '../../domain/day-log';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { TodayService } from '../../application/today.service';
import { LocalDate } from '@shared/domain/local-date';
import { formatNearDay } from '@shared/ui/format';
import { recapText } from './recap-text';

const COPIED = 'Copied';

/** How the day felt, in a number and a few words. */
@Component({
  selector: 'app-day-card',
  host: { class: 'card' },
  templateUrl: './day-card.component.html',
  styleUrl: './day-card.component.css',
})
export class DayCard {
  private readonly service = inject(DayLogService);
  private readonly trackers = inject(TrackersService);
  private readonly window = inject(DOCUMENT).defaultView;

  private readonly today = inject(TodayService).today;

  /** Today when it isn't given. */
  readonly day = input<LocalDate | null>(null);
  /** The text of the button that leaves this day. Without it there is no button. */
  readonly closeLabel = input('');
  readonly closed = output();

  protected readonly maxRecap = MAX_RECAP;
  protected readonly minScore = MIN_SCORE;
  protected readonly maxScore = MAX_SCORE;
  private readonly shown = computed(() => this.day() ?? this.today());
  protected readonly log = computed(() => this.service.on(this.shown()));
  protected readonly name = computed(() => {
    const name = formatNearDay(this.shown(), this.today());
    return name === 'Today' || name === 'Yesterday' ? name.toLowerCase() : name;
  });
  private readonly text = computed(() =>
    recapText(this.log(), this.trackers.current(), this.trackers.progressOn(this.shown())),
  );
  /** Goes away once the text is no longer what was copied. */
  protected readonly message = linkedSignal({ source: this.text, computation: () => '' });
  protected readonly isCopied = computed(() => this.message() === COPIED);

  /** Returns what the field should show, which can differ from what was typed. */
  protected rate(value: string): string {
    const score = value === '' ? null : toScore(Number(value));
    void this.service.change(this.shown(), { score });
    return score === null ? '' : String(score);
  }

  protected write(recap: string): void {
    void this.service.change(this.shown(), { recap });
  }

  protected async copy(): Promise<void> {
    try {
      if (!this.window) return;
      await this.window.navigator.clipboard.writeText(this.text());
      this.message.set(COPIED);
    } catch {
      this.message.set("The browser didn't allow copying");
    }
  }
}
