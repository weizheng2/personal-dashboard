import { InjectionToken } from '@angular/core';
import { LocalDate } from '../../domain/local-date';

export interface Clock {
  today(): LocalDate;
}

export const CLOCK = new InjectionToken<Clock>('Clock');
