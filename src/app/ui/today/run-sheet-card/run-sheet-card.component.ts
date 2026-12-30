import { Component, computed, inject } from '@angular/core';
import { CalendarService } from '@application/calendar/calendar.service';
import { TasksService } from '@application/tasks/tasks.service';
import { TodayService } from '@application/today/today.service';
import { endOf, eventsOn } from '@domain/calendar/calendar-event';
import { isLate } from '@domain/tasks/task';
import { formatNearDay, formatTime } from '@ui/shared/format';

/** Today in order: what has a time, then what is due. */
@Component({
  selector: 'app-run-sheet-card',
  host: { class: 'card' },
  template: `
    <div class="card-title">
      <h2>Run sheet</h2>
      @if (rows().length > 0) {
        <p class="muted small">{{ done() }} of {{ rows().length }} done</p>
      }
    </div>
    <ol>
      @for (row of rows(); track row.id) {
        <li [class.now]="row.isNow" [class.done]="row.done">
          <span class="time small">{{ row.time }}</span>
          <label>
            <input type="checkbox" [checked]="row.done" (change)="row.toggle()" />
            <span class="name">{{ row.title }}</span>
            @if (row.isNow) {
              <span class="tag">Now</span>
            }
            @if (row.late) {
              <span class="tag late">{{ row.late }}</span>
            }
          </label>
        </li>
      } @empty {
        <li class="muted">Nothing booked or due today.</li>
      }
    </ol>
  `,
  styleUrl: './run-sheet-card.component.css',
})
export class RunSheetCard {
  private readonly calendar = inject(CalendarService);
  private readonly tasks = inject(TasksService);
  private readonly todayService = inject(TodayService);

  protected readonly rows = computed(() => {
    const today = this.todayService.today();
    const minute = this.todayService.minute();
    const events = eventsOn(this.calendar.events(), today).map((event) => ({
      id: event.id,
      title: event.title,
      time: event.start === null ? 'All day' : formatTime(event.start),
      isNow: event.start !== null && event.start <= minute && minute < endOf(event),
      done: event.doneDays.includes(today),
      late: '',
      toggle: () => void this.calendar.toggle(event.id, today),
    }));
    const tasks = this.tasks.forToday().map((task) => ({
      id: task.id,
      title: task.title,
      time: 'Due',
      isNow: false,
      done: task.status === 'done',
      late: isLate(task, today) && task.due ? formatNearDay(task.due, today) : '',
      toggle: () => void this.tasks.move(task.id, task.status === 'done' ? 'todo' : 'done'),
    }));
    return [...events, ...tasks];
  });
  protected readonly done = computed(() => this.rows().filter((row) => row.done).length);
}
