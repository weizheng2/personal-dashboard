import { Clock } from '@application/ports/clock';
import { localDate, LocalDate } from '@domain/local-date';

export class FixedClock implements Clock {
  constructor(private day: LocalDate = localDate('2026-12-30')) {}

  today(): LocalDate {
    return this.day;
  }

  moveTo(day: string): void {
    this.day = localDate(day);
  }
}
