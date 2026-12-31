import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrackerDraft, TrackersService } from '../../application/trackers.service';
import { TodayService } from '@modules/today/application/today.service';
import { streakOf } from '../../domain/streak';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { injectFocus } from '@shared/ui/inject-focus';
import { countOf } from '@shared/ui/format';
import { TrackerForm } from '../tracker-form/tracker-form.component';
import { describeTracker } from '../tracker-text';

@Component({
  selector: 'app-trackers-page',
  imports: [ConfirmButton, RouterLink, TrackerForm],
  templateUrl: './trackers-page.component.html',
  styleUrl: './trackers-page.component.css',
})
export class TrackersPage {
  private readonly service = inject(TrackersService);
  private readonly focus = injectFocus();
  private readonly today = inject(TodayService).today;

  /** The id of the tracker being edited, or `new`. */
  protected readonly editing = signal<string | null>(null);

  protected readonly items = computed(() =>
    this.service.ordered().map((tracker, index, all) => {
      const { current, unit } = streakOf(tracker, this.today());
      return {
        tracker,
        description: describeTracker(tracker),
        tag: { focus: 'Focus', active: '', paused: 'Paused' }[tracker.status],
        isFirst: all[index - 1]?.status !== tracker.status,
        isLast: all[index + 1]?.status !== tracker.status,
        streak: countOf(current, unit),
      };
    }),
  );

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
    const row = `[data-tracker=${JSON.stringify(id)}]`;
    this.focus(`${row} ${same}:enabled`, `${row} ${other}:enabled`);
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
    this.focus(id === 'new' ? '.add' : `[data-tracker=${JSON.stringify(id)}] .edit`);
  }
}
