import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { WeekService } from '@modules/week/application/week.service';

describe('WeekService', () => {
  it('should save the ratings of a week', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(WeekService);
    const monday = localDate('2026-12-28');
    await service.rate(monday, 'fun', 7);
    await service.rate(monday, 'work', 5);
    expect(service.plan(monday)).toMatchObject({ balance: { fun: 7, work: 5 } });
    expect(service.balance().fun).toBe(7);
  });
});
