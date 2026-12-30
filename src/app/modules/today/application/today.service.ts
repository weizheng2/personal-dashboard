import { inject, Injectable, signal } from '@angular/core';
import { CLOCK } from '@shared/application/ports/clock';

@Injectable({ providedIn: 'root' })
export class TodayService {
  private readonly clock = inject(CLOCK);
  private readonly day = signal(this.clock.today());

  private readonly minuteOfDay = signal(this.clock.minuteOfDay());

  readonly today = this.day.asReadonly();
  /** Minutes since midnight. */
  readonly minute = this.minuteOfDay.asReadonly();

  /** Call now and then, and when the app comes back into view: midnight may have passed. */
  refresh(): void {
    this.day.set(this.clock.today());
    this.minuteOfDay.set(this.clock.minuteOfDay());
  }
}
