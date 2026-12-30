import { TestBed } from '@angular/core/testing';
import { localDate } from '@domain/dates/local-date';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { HabitsService } from '../habits/habits.service';
import { YearService } from './year.service';

describe('YearService', () => {
  it('should follow the habits as they are ticked', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(YearService);
    expect(service.thisYear().goodDays).toBe(0);
    await TestBed.inject(HabitsService).toggle('habit-1', localDate('2026-12-30'));
    expect(service.thisYear().goodDays).toBe(1);
    expect(service.streak()).toBe(1);
    expect(service.todayScore()).toEqual({ done: 1, total: 1 });
  });
});
