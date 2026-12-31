import { Component, computed, inject, signal } from '@angular/core';
import { TrackerDraft, TrackersService } from '../../application/trackers.service';
import { TodayService } from '@modules/today/application/today.service';
import { keptDays, Tracker } from '../../domain/tracker';
import { LocalDate } from '@shared/domain/local-date';
import { streakOf } from '../../domain/streak';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { injectFocus } from '@shared/ui/inject-focus';
import { countOf } from '@shared/ui/format';
import { TrackerForm } from '../tracker-form/tracker-form.component';
import { TrackerGrid } from '../tracker-grid/tracker-grid.component';
import { TrackerLog } from '../tracker-log/tracker-log.component';
import { describeTracker } from '../tracker-text';

@Component({
  selector: 'app-trackers-page',
  imports: [ConfirmButton, TrackerForm, TrackerGrid, TrackerLog],
  templateUrl: './trackers-page.component.html',
  styleUrl: './trackers-page.component.css',
})
export class TrackersPage {
  private readonly service = inject(TrackersService);
  private readonly focus = injectFocus();
  protected readonly today = inject(TodayService).today;

  /** The id of the tracker being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);
  /** The day whose amount is shown, when it isn't today. */
  private readonly chosen = signal<{ readonly id: string; readonly day: LocalDate } | null>(null);

  protected readonly items = computed(() => {
    const chosen = this.chosen();
    return this.service.ordered().map((tracker, index, all) => {
      const streak = streakOf(tracker, this.today());
      return {
        tracker,
        description: describeTracker(tracker),
        tag: { focus: 'Focus', active: '', paused: 'Paused' }[tracker.status],
        isWide: tracker.status === 'focus',
        isFirst: all[index - 1]?.status !== tracker.status,
        isLast: all[index + 1]?.status !== tracker.status,
        day: chosen?.id === tracker.id ? chosen.day : this.today(),
        isMeasured: tracker.target.kind !== 'check',
        current: countOf(streak.current, streak.unit),
        best: countOf(streak.best, streak.unit),
        total: countOf(keptDays(tracker).length, 'day'),
      };
    });
  });

  /** A tick changes at once. An amount has to be typed first. */
  protected choose(tracker: Tracker, day: LocalDate): void {
    if (tracker.target.kind === 'check') void this.service.toggle(tracker.id, day);
    else this.chosen.set({ id: tracker.id, day });
  }

  protected add(draft: TrackerDraft): void {
    void this.service.add(draft);
    this.close();
  }

  protected edit(id: string, draft: TrackerDraft): void {
    void this.service.edit(id, draft);
    this.close();
  }

  protected move(id: string, places: -1 | 1): void {
    void this.service.move(id, places);
    const [same, other] = places === -1 ? ['.up', '.down'] : ['.down', '.up'];
    this.focus(`${same}:enabled`, `${other}:enabled`);
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.editing.set(null);
    this.focus('.add');
  }

  /** Gives focus back to the button that opened the form. */
  protected close(): void {
    const id = this.editing();
    this.editing.set(null);
    this.focus(id === 'new' ? '.add' : `[data-edit=${JSON.stringify(id)}]`);
  }
}
