import { TestBed } from '@angular/core/testing';
import { localDate } from '@domain/dates/local-date';
import { aDashboard, anEvent } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { CalendarService } from './calendar.service';

describe('CalendarService', () => {
  it('should tick one day, edit and remove an event', async () => {
    await setupApplication(aDashboard({ events: [anEvent({ repeat: 'daily' })] }));
    const service = TestBed.inject(CalendarService);
    await service.toggle('event-1', localDate('2026-12-30'));
    const { date, start, minutes } = anEvent();
    await service.edit('event-1', { title: ' Row ', date, start, minutes, repeat: 'daily' });
    expect(service.events()).toMatchObject([{ title: 'Row', doneDays: ['2026-12-30'] }]);
    await service.remove('event-1');
    expect(service.events()).toEqual([]);
  });
});
