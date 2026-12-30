import { TestBed } from '@angular/core/testing';
import { localDate } from '@domain/dates/local-date';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { WeekService } from './week.service';

describe('WeekService', () => {
  it('should save the focus and the ratings of a week', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(WeekService);
    const monday = localDate('2026-12-28');
    await service.focusOn(monday, ' Rest ');
    await service.rate(monday, 'fun', 7);
    await service.rate(monday, 'work', 5);
    expect(service.plan(monday)).toMatchObject({ focus: 'Rest', balance: { fun: 7, work: 5 } });
    expect(service.balance().fun).toBe(7);
  });
});
