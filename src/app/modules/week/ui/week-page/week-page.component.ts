import { Component, computed, inject, linkedSignal } from '@angular/core';
import { TodayService } from '@modules/today/application/today.service';
import { addDays, startOfWeek } from '@shared/domain/local-date';
import { formatShortDate } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';
import { Timetable } from '../timetable/timetable.component';
import { WeeklyReview } from '../weekly-review/weekly-review.component';

@Component({
  selector: 'app-week-page',
  imports: [Timetable, WeeklyReview],
  templateUrl: './week-page.component.html',
})
export class WeekPage {
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();

  private readonly thisMonday = computed(() => startOfWeek(this.today()));
  /** Follows the calendar into a new week unless another one was chosen. */
  protected readonly monday = linkedSignal(() => this.thisMonday());
  protected readonly isThisWeek = computed(() => this.monday() === this.thisMonday());
  protected readonly title = computed(
    () => `${formatShortDate(this.monday())} to ${formatShortDate(addDays(this.monday(), 6))}`,
  );

  protected move(weeks: number): void {
    this.monday.update((monday) => addDays(monday, weeks * 7));
  }

  protected showThisWeek(): void {
    this.monday.set(this.thisMonday());
    this.focus('.previous');
  }
}
