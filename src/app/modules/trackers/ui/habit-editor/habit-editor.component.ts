import { Component, inject, input, output } from '@angular/core';
import { TrackerDraft, TrackersService } from '../../application/trackers.service';
import { Tracker } from '../../domain/tracker';
import { TrackerForm } from '../tracker-form/tracker-form.component';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';

/** Adds a habit, or changes or deletes one. */
@Component({
  selector: 'app-habit-editor',
  imports: [ConfirmButton, TrackerForm],
  templateUrl: './habit-editor.component.html',
  styleUrl: './habit-editor.component.css',
})
export class HabitEditor {
  private readonly service = inject(TrackersService);

  /** `null` for a new one. */
  readonly tracker = input<Tracker | null>(null);
  readonly closed = output();

  protected save(draft: TrackerDraft): void {
    const tracker = this.tracker();
    void (tracker ? this.service.edit(tracker.id, draft) : this.service.add(draft));
    this.closed.emit();
  }

  protected resume(id: string): void {
    void this.service.resume(id);
    this.closed.emit();
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.closed.emit();
  }
}
