import { TestBed } from '@angular/core/testing';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { DayLogService } from './day-log.service';
import { TodayService } from './today.service';

describe('DayLogService', () => {
  it('should start each day empty and keep the last seven', async () => {
    const { clock } = await setupApplication(aDashboard());
    const service = TestBed.inject(DayLogService);
    await service.track('water', 3);
    await service.changePriority(0, { title: 'Call home' });
    clock.moveTo('2026-12-31');
    TestBed.inject(TodayService).refresh();
    expect(service.log().water).toBe(0);
    expect(service.recent().map((log) => log.water)).toEqual([0, 0, 0, 0, 0, 3, 0]);
  });
});
