import { Component, computed, inject } from '@angular/core';
import { CalendarService } from '@modules/calendar/application/calendar.service';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { TodayService } from '../../application/today.service';
import { quoteOn } from '../../domain/quote';
import { eventsOn } from '@modules/calendar/domain/calendar-event';
import { daysBetween, localDate } from '@shared/domain/local-date';
import { formatDayAndMonth, formatWeekday } from '@shared/ui/format';

const FIRST_DAY = localDate('2026-01-01');

/** The day at a glance: how far it is, what is left, what comes next and one reason why. */
@Component({
  selector: 'app-day-header',
  host: { class: 'card' },
  templateUrl: './day-header.component.html',
  styleUrl: './day-header.component.css',
})
export class DayHeader {
  private readonly todayService = inject(TodayService);
  private readonly trackersService = inject(TrackersService);
  private readonly today = this.todayService.today;
  private readonly appearance = inject(AppearanceService);
  private readonly events = inject(CalendarService).events;

  protected readonly weekday = computed(() => formatWeekday(this.today()));
  protected readonly date = computed(() => formatDayAndMonth(this.today()));

  protected readonly picture = this.appearance.artwork;
  protected readonly quote = computed(() => quoteOn(this.today()));

  protected readonly progress = this.trackersService.progress;
  protected readonly beads = computed(() => {
    const { done, total } = this.progress();
    return Array.from({ length: total }, (_, index) => index < done);
  });
  protected readonly left = computed(() =>
    this.progress()
      .open.map((tracker) => tracker.name)
      .join(', '),
  );

  protected readonly next = computed(() => {
    const minute = this.todayService.minute();
    const event = eventsOn(this.events(), this.today()).find(
      ({ start }) => (start ?? -1) >= minute,
    );
    if (!event) return null;
    const wait = (event.start ?? 0) - minute;
    const [hours, minutes] = [Math.floor(wait / 60), wait % 60];
    const text = [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
    return { title: event.title, when: wait === 0 ? 'now' : `in ${text}` };
  });

  /** Another one each day, in turn. */
  protected readonly why = computed(() => {
    const trackers = this.trackersService.current().filter((tracker) => tracker.why);
    const day = Math.abs(daysBetween(FIRST_DAY, this.today()));
    return trackers[day % trackers.length] ?? null;
  });
}
