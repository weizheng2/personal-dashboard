import { Injectable } from '@angular/core';
import { Clock } from '@application/ports/clock';
import { LocalDate, toLocalDate } from '@domain/dates/local-date';

@Injectable()
export class SystemClock implements Clock {
  today(): LocalDate {
    return toLocalDate(new Date());
  }

  minuteOfDay(): number {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }
}
