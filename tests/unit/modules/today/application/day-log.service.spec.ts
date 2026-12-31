import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { DayLogService } from '@modules/today/application/day-log.service';

describe('DayLogService', () => {
  it('should change an earlier day, but not a future one', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(DayLogService);
    const yesterday = localDate('2026-12-29');
    await service.change(yesterday, { score: 8 });
    await service.change(localDate('2026-12-31'), { score: 3 });
    expect(service.written()).toEqual([{ date: yesterday, score: 8, recap: '' }]);
    expect(service.earlier(2).map(({ date, score }) => [date, score])).toEqual([
      ['2026-12-29', 8],
      ['2026-12-28', null],
    ]);
  });
});
