import { Clock } from '@shared/application/ports/clock';
import { localDate, LocalDate } from '@shared/domain/local-date';

export class FixedClock implements Clock {
  constructor(private day: LocalDate = localDate('2026-12-30')) {}

  today(): LocalDate {
    return this.day;
  }

  minuteOfDay(): number {
    return 14 * 60 + 20;
  }

  moveTo(day: string): void {
    this.day = localDate(day);
  }
}
