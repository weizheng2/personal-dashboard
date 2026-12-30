import { inject, Injectable, signal } from '@angular/core';
import { CLOCK } from './ports/clock';

@Injectable({ providedIn: 'root' })
export class TodayService {
  private readonly clock = inject(CLOCK);
  private readonly day = signal(this.clock.today());

  readonly today = this.day.asReadonly();

  /** Call when the app comes back into view, because midnight may have passed. */
  refresh(): void {
    this.day.set(this.clock.today());
  }
}
