import { Component, computed, inject } from '@angular/core';
import { CalendarService } from '@modules/week/application/calendar.service';
import { TasksService } from '@modules/tasks/application/tasks.service';
import { TodayService } from '../../application/today.service';
import { endOf, eventsOn } from '@modules/week/domain/calendar-event';
import { isLate } from '@modules/tasks/domain/task';
import { formatNearDay, formatTime } from '@shared/ui/format';

/** Today in order: what has a time, then what is due. */
@Component({
  selector: 'app-run-sheet-card',
  host: { class: 'card' },
  templateUrl: './run-sheet-card.component.html',
  styleUrl: './run-sheet-card.component.css',
})
export class RunSheetCard {
  private readonly calendar = inject(CalendarService);
  private readonly tasks = inject(TasksService);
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
  protected readonly due = computed(() => {
    const today = this.todayService.today();
    return this.tasks.forToday().map((task) => ({
      id: task.id,
      title: task.title,
      done: task.status === 'done',
      late: isLate(task, today) && task.due ? formatNearDay(task.due, today) : '',
    }));
  });
  protected readonly done = computed(() => this.due().filter((task) => task.done).length);

  protected toggle(id: string, done: boolean): void {
    void this.tasks.move(id, done ? 'todo' : 'done');
  }
}
