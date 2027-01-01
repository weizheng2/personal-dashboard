import { Injectable } from '@angular/core';
import { Clock } from '../application/ports/clock';
import { LocalDate, toLocalDate } from '../domain/local-date';

@Injectable()
export class SystemClock implements Clock {
  today(): LocalDate {
    return toLocalDate(new Date());
  }
}
