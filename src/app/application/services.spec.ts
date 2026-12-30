import { TestBed } from '@angular/core/testing';
import { InvalidDashboardError } from '@domain/dashboard.parser';
import { aDashboard, aGoal, aHabit, days } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { localDate } from '@domain/local-date';
import { BackupService } from './backup.service';
import { GoalsService } from './goals.service';
import { HabitsService } from './habits.service';
import { ThemeService } from './theme.service';
import { TodayService } from './today.service';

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
    await service.add({ name: '  ', color: 'green', timesPerWeek: 7 });
    await service.add({ name: ' Juggle ', color: 'green', timesPerWeek: 3 });
    expect(service.habits()).toEqual([
      expect.objectContaining({ name: 'Juggle', schedule: { kind: 'weekly', timesPerWeek: 3 } }),
    ]);
  });

  it('should keep the history when editing, and remove a habit', async () => {
    const habit = aHabit({ completedDays: days('2026-12-29') });
    await setupApplication(aDashboard({ habits: [habit] }));
    const service = TestBed.inject(HabitsService);
    await service.edit('habit-1', { name: 'Yoga', color: 'violet', timesPerWeek: 7 });
    expect(service.habits()).toEqual([{ ...habit, name: 'Yoga', color: 'violet' }]);
    await service.remove('habit-1');
    expect(service.habits()).toEqual([]);
  });
});

describe('GoalsService', () => {
  it('should tick a step', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(GoalsService);
    await service.toggleStep('goal-1', 'step-2');
    expect(service.goals()[0]?.steps.every((step) => step.done)).toBe(true);
  });

  it('should keep existing steps, add new ones and drop blank ones when editing', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(GoalsService);
    const goal = aGoal();
    await service.edit('goal-1', {
      ...goal,
      steps: [...goal.steps, { title: ' Harvest ', done: false }, { title: ' ', done: false }],
    });
    expect(service.goals()[0]?.steps).toEqual([
      ...goal.steps,
      { id: expect.any(String), title: 'Harvest', done: false },
    ]);
  });
});

describe('ThemeService', () => {
  it('should save the chosen theme', async () => {
    const { storage } = await setupApplication(aDashboard());
    await TestBed.inject(ThemeService).choose('dark');
    expect(TestBed.inject(ThemeService).theme()).toBe('dark');
    expect((await storage.load())?.theme).toBe('dark');
  });
});

describe('BackupService', () => {
  it('should name the export so that git ignores it', async () => {
    await setupApplication(aDashboard());
    expect(TestBed.inject(BackupService).createFile().name).toBe(
      'dashboard-2026-12-30-backup.json',
    );
  });

  it('should restore an exported dashboard', async () => {
    const { store } = await setupApplication(aDashboard());
    const service = TestBed.inject(BackupService);
    const { content } = service.createFile();
    await store.reset();
    await service.restore(service.read(content));
    expect(store.dashboard()).toEqual(aDashboard());
  });

  it.each(['not json', '{"version":1}'])('should reject %s and change nothing', async (content) => {
    const { store } = await setupApplication(aDashboard());
    expect(() => TestBed.inject(BackupService).read(content)).toThrow(InvalidDashboardError);
    expect(store.dashboard()).toEqual(aDashboard());
  });
});
