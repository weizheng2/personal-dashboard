import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, aHabit, days } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TodayService } from '@modules/today/application/today.service';
import { HabitsService } from '@modules/habits/application/habits.service';

describe('HabitsService', () => {
  it('should complete a day and save it', async () => {
    const { storage } = await setupApplication(aDashboard());
    const service = TestBed.inject(HabitsService);
    await service.toggle('habit-1', localDate('2026-12-30'));
    expect(service.habits()[0]?.completedDays).toEqual(['2026-12-30']);
    expect((await storage.load())?.habits).toEqual(service.habits());
  });

  it('should not complete tomorrow until tomorrow arrives', async () => {
    const { clock } = await setupApplication(aDashboard());
    const service = TestBed.inject(HabitsService);
    await service.toggle('habit-1', localDate('2026-12-31'));
    expect(service.habits()[0]?.completedDays).toEqual([]);

    clock.moveTo('2026-12-31');
    TestBed.inject(TodayService).refresh();
    await service.toggle('habit-1', localDate('2026-12-31'));
    expect(service.habits()[0]?.completedDays).toEqual(['2026-12-31']);
  });

  it('should add a habit, but not one without a name', async () => {
    await setupApplication(aDashboard({ habits: [] }));
    const service = TestBed.inject(HabitsService);
    await service.add({ name: '  ', timesPerWeek: 7 });
    await service.add({ name: ' Juggle ', timesPerWeek: 3 });
    expect(service.habits()).toEqual([
      expect.objectContaining({ name: 'Juggle', schedule: { kind: 'weekly', timesPerWeek: 3 } }),
    ]);
  });

  it('should keep the history when editing, and remove a habit', async () => {
    const habit = aHabit({ completedDays: days('2026-12-29') });
    await setupApplication(aDashboard({ habits: [habit] }));
    const service = TestBed.inject(HabitsService);
    await service.edit('habit-1', { name: 'Yoga', timesPerWeek: 7 });
    expect(service.habits()).toEqual([{ ...habit, name: 'Yoga' }]);
    await service.remove('habit-1');
    expect(service.habits()).toEqual([]);
  });
});
