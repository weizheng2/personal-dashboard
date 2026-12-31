import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TrackersService } from '@modules/trackers/application/trackers.service';
import { YearService } from '@modules/year/application/year.service';

describe('YearService', () => {
  it('should follow the trackers as they are ticked', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(YearService);
    expect(service.thisYear().goodDays).toBe(0);
    await TestBed.inject(TrackersService).toggle('tracker-1', localDate('2026-12-30'));
    expect(service.thisYear().goodDays).toBe(1);
    expect(service.streak()).toBe(1);
    expect(service.todayScore()).toEqual({ done: 1, total: 1 });
  });
});
