import { TestBed } from '@angular/core/testing';
import { InvalidDashboardError } from '@domain/dashboard.parser';
import { aDashboard, aGoal, aHabit, anEvent, aTask, days } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { localDate } from '@domain/local-date';
import { AppearanceService } from './appearance.service';
import { BackupService } from './backup.service';
import { CalendarService } from './calendar.service';
import { DayLogService } from './day-log.service';
import { GoalsService } from './goals.service';
import { HabitsService } from './habits.service';
import { NotesService } from './notes.service';
import { QuickAddService } from './quick-add.service';
import { TasksService } from './tasks.service';
import { TodayService } from './today.service';
import { WeekService } from './week.service';
import { YearService } from './year.service';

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

describe('AppearanceService', () => {
  it('should save the chosen theme and accent', async () => {
    const { storage } = await setupApplication(aDashboard());
    const service = TestBed.inject(AppearanceService);
    await service.chooseTheme('dark');
    await service.chooseAccent('sea');
    expect(service.theme()).toBe('dark');
    expect(await storage.load()).toMatchObject({ theme: 'dark', accent: 'sea' });
  });
});

describe('QuickAddService', () => {
  it('should file each line where it belongs, and undo them together', async () => {
    const { store } = await setupApplication(aDashboard({ tasks: [aTask()] }));
    const added = await TestBed.inject(QuickAddService).add('Dentist Friday 5pm\n\nOrder paint');
    expect(store.dashboard().events).toMatchObject([{ title: 'Dentist', start: 1020 }]);
    expect(store.dashboard().tasks).toMatchObject([
      { title: 'Buy lamps' },
      { title: 'Order paint', status: 'todo', doneOn: null },
    ]);
    await added?.undo();
    expect(store.dashboard()).toEqual(aDashboard({ tasks: [aTask()] }));
  });

  it('should do nothing without text', async () => {
    await setupApplication(aDashboard());
    expect(await TestBed.inject(QuickAddService).add(' \n ')).toBeNull();
  });
});

describe('TasksService', () => {
  it('should finish a task today and clear only the finished ones of a project', async () => {
    const tasks = [
      aTask({ id: 'a', project: 'Site' }),
      aTask({ id: 'b', status: 'done' }),
      aTask({ id: 'c', project: 'Site' }),
    ];
    await setupApplication(aDashboard({ tasks }));
    const service = TestBed.inject(TasksService);
    await service.move('a', 'done');
    expect(service.tasks()[0]).toMatchObject({ status: 'done', doneOn: '2026-12-30' });
    await service.clearDone('Site');
    expect(service.tasks().map((task) => task.id)).toEqual(['b', 'c']);
    await service.clearDone(null);
    expect(service.tasks().map((task) => task.id)).toEqual(['c']);
  });

  it('should keep the old title when the new one is blank', async () => {
    await setupApplication(aDashboard({ tasks: [aTask()] }));
    const service = TestBed.inject(TasksService);
    await service.edit('task-1', { ...aTask(), title: '  ' });
    expect(service.tasks()).toEqual([aTask()]);
  });
});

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

describe('NotesService', () => {
  it('should add, edit and remove a note', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(NotesService);
    const id = await service.add();
    await service.edit(id, { text: 'Hello' });
    expect(service.notes()).toEqual([{ id, title: '', text: 'Hello' }]);
    await service.remove(id);
    expect(service.notes()).toEqual([]);
  });
});

describe('YearService', () => {
  it('should follow the habits as they are ticked', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(YearService);
    expect(service.thisYear().goodDays).toBe(0);
    await TestBed.inject(HabitsService).toggle('habit-1', localDate('2026-12-30'));
    expect(service.thisYear().goodDays).toBe(1);
    expect(service.streak()).toBe(1);
    expect(service.todayScore()).toEqual({ done: 1, total: 1 });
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
