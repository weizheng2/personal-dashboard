import { InjectionToken } from '@angular/core';
import { LocalDate } from '@domain/dates/local-date';

export interface Clock {
  today(): LocalDate;
  /** Minutes since midnight. */
  minuteOfDay(): number;
}

export const CLOCK = new InjectionToken<Clock>('Clock');
