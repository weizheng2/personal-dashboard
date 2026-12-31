import { Component, computed, inject } from '@angular/core';
import { CalendarService } from '@modules/week/application/calendar.service';
import { TodayService } from '../../application/today.service';
import { endOf, eventsOn } from '@modules/week/domain/calendar-event';
import { formatTime } from '@shared/ui/format';

/** The events of today in order. */
@Component({
  selector: 'app-run-sheet-card',
  host: { class: 'card' },
  templateUrl: './run-sheet-card.component.html',
  styleUrl: './run-sheet-card.component.css',
})
export class RunSheetCard {
  private readonly calendar = inject(CalendarService);
  private readonly todayService = inject(TodayService);

  protected readonly events = computed(() => {
    const minute = this.todayService.minute();
    return eventsOn(this.calendar.events(), this.todayService.today()).map((event) => ({
      id: event.id,
      title: event.title,
      time: event.start === null ? 'All day' : formatTime(event.start),
      isNow: event.start !== null && event.start <= minute && minute < endOf(event),
    }));
  });
}
