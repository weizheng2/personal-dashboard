import { Component, computed, DOCUMENT, inject, linkedSignal } from '@angular/core';
import { DayLogService } from '../../application/day-log.service';
import { MAX_RECAP, MAX_SCORE, MIN_SCORE, toScore } from '../../domain/day-log';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { recapText } from './recap-text';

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

  protected readonly maxRecap = MAX_RECAP;
  protected readonly minScore = MIN_SCORE;
  protected readonly maxScore = MAX_SCORE;
  protected readonly log = this.service.log;
  private readonly text = computed(() =>
    recapText(this.log(), this.trackers.current(), this.trackers.progress()),
  );
  /** Goes away once the text is no longer what was copied. */
  protected readonly message = linkedSignal({ source: this.text, computation: () => '' });

  /** Returns what the field should show, which can differ from what was typed. */
  protected rate(value: string): string {
    const score = value === '' ? null : toScore(Number(value));
    void this.service.change({ score });
    return score === null ? '' : String(score);
  }

  protected write(recap: string): void {
    void this.service.change({ recap });
  }

  protected async copy(): Promise<void> {
    try {
      if (!this.window) return;
      await this.window.navigator.clipboard.writeText(this.text());
      this.message.set('Copied');
    } catch {
      this.message.set("The browser didn't allow copying");
    }
  }
}
