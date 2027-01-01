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
    const today = () => service.thisYear().months[11]?.[29]?.ratio;
    expect(today()).toBe(0);
    await TestBed.inject(TrackersService).toggle('tracker-1', localDate('2026-12-30'));
    expect(today()).toBe(1);
  });
});
