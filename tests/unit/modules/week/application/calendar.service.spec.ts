import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, anEvent } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { CalendarService } from '@modules/week/application/calendar.service';

describe('CalendarService', () => {
  it('should add an event, but not one without a title', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(CalendarService);
    const { date, start, minutes, repeat } = anEvent();
    expect(await service.add({ title: ' ', date, start, minutes, repeat })).toBeNull();
    const id = await service.add({ title: ' Swim ', date, start, minutes, repeat });
    expect(service.events()).toEqual([anEvent({ id: id ?? '' })]);
  });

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
