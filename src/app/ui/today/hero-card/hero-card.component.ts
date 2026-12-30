import { Component, computed, inject } from '@angular/core';
import { CalendarService } from '@application/calendar/calendar.service';
import { TodayService } from '@application/today/today.service';
import { YearService } from '@application/year/year.service';
import { eventsOn } from '@domain/calendar/calendar-event';
import { addDays, daysBetween, localDate } from '@domain/dates/local-date';
import {
  countOf,
  formatDayAndMonth,
  formatLongMonth,
  formatTime,
  formatWeekday,
} from '@ui/shared/format';

@Component({
  selector: 'app-hero-card',
  host: { class: 'card' },
  template: `
    <p class="top" aria-hidden="true">
      <span>{{ time() }}</span>
      <span>{{ percent() }}%</span>
    </p>
    <div>
      <h1>{{ weekday() }}</h1>
      <p class="date">{{ date() }}</p>
    </div>
    <p class="beads">
      @for (bead of beads(); track $index) {
        <span [class.done]="bead"></span>
      }
      <span class="visually-hidden">{{ score().done }} of {{ score().total }} done today</span>
    </p>
    <p class="next">
      @if (next(); as event) {
        <strong>{{ event.title }}</strong>
        <span class="muted">{{ event.when }}</span>
      } @else {
        <strong>Nothing else booked today</strong>
      }
    </p>
    <div class="small">
      <p>{{ month().text }}</p>
      <span class="track"><span [style.width.%]="month().percent"></span></span>
    </div>
  `,
  styleUrl: './hero-card.component.css',
})
export class HeroCard {
  private readonly todayService = inject(TodayService);
  private readonly today = this.todayService.today;
  private readonly events = inject(CalendarService).events;

  protected readonly score = inject(YearService).todayScore;
  protected readonly time = computed(() => formatTime(this.todayService.minute()));
  protected readonly weekday = computed(() => formatWeekday(this.today()));
  protected readonly date = computed(() => formatDayAndMonth(this.today()));

  protected readonly percent = computed(() => {
    const { done, total } = this.score();
    return total === 0 ? 0 : Math.round((done / total) * 100);
  });
  protected readonly beads = computed(() => {
    const { done, total } = this.score();
    return Array.from({ length: total }, (_, index) => index < done);
  });

  protected readonly next = computed(() => {
    const minute = this.todayService.minute();
    const event = eventsOn(this.events(), this.today()).find(
      ({ start, doneDays }) => (start ?? -1) >= minute && !doneDays.includes(this.today()),
    );
    if (!event) return null;
    const wait = (event.start ?? 0) - minute;
    const [hours, minutes] = [Math.floor(wait / 60), wait % 60];
    const text = [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
    return { title: event.title, when: wait === 0 ? 'now' : `in ${text}` };
  });

  protected readonly month = computed(() => {
    const first = localDate(`${this.today().slice(0, 7)}-01`);
    const nextMonth = localDate(`${addDays(first, 31).slice(0, 7)}-01`);
    const length = daysBetween(first, nextMonth);
    const left = daysBetween(this.today(), nextMonth) - 1;
    return {
      text: `${countOf(left, 'day')} left in ${formatLongMonth(this.today())}`,
      percent: ((length - left) / length) * 100,
    };
  });
}
