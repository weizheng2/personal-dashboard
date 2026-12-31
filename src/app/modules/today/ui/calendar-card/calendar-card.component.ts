import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CalendarService } from '@modules/calendar/application/calendar.service';
import { TodayService } from '../../application/today.service';
import { endOf, eventsOn } from '@modules/calendar/domain/calendar-event';
import { formatTime } from '@shared/ui/format';

/** The events of today in order. */
@Component({
  selector: 'app-calendar-card',
  imports: [RouterLink],
  host: { class: 'card' },
  templateUrl: './calendar-card.component.html',
  styleUrl: './calendar-card.component.css',
})
export class CalendarCard {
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
