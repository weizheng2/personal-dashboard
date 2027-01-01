import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, aTracker, days, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TodayService } from '@modules/today/application/today.service';
import { TrackerDraft, TrackersService } from '@modules/trackers/application/trackers.service';

const today = localDate('2026-12-30');
const draft: TrackerDraft = {
  name: ' Study ',
  why: '',
  target: { kind: 'atLeast', amount: 25, unit: 'min', steps: [5] },
  status: 'focus',
  timesPerWeek: 3,
  categories: [{ name: ' Maths ' }, { name: ' ' }],
};

describe('TrackersService', () => {
  it('should tick a day and save it', async () => {
    const { storage } = await setupApplication(aDashboard());
    const service = TestBed.inject(TrackersService);
    await service.toggle('tracker-1', today);
    expect(service.trackers()[0]?.entries).toEqual(ticks([today]));
    expect((await storage.load())?.trackers).toEqual(service.trackers());
  });

  it('should not tick tomorrow until tomorrow arrives', async () => {
    const { clock } = await setupApplication(aDashboard());
    const service = TestBed.inject(TrackersService);
    const tomorrow = localDate('2026-12-31');
    await service.toggle('tracker-1', tomorrow);
    expect(service.trackers()[0]?.entries).toEqual([]);

    clock.moveTo('2026-12-31');
    TestBed.inject(TodayService).refresh();
    await service.toggle('tracker-1', tomorrow);
    expect(service.trackers()[0]?.entries).toEqual(ticks([tomorrow]));
  });

  it('should add up amounts and never go below zero', async () => {
    const tracker = aTracker({
      target: { kind: 'atMost', amount: 3, unit: 'hours', steps: [0.5] },
    });
    await setupApplication(aDashboard({ trackers: [tracker] }));
    const service = TestBed.inject(TrackersService);
    await service.addAmount('tracker-1', today, null, 0.5);
    await service.addAmount('tracker-1', today, null, 1);
    expect(service.trackers()[0]?.entries).toMatchObject([{ amount: 1.5 }]);
    await service.addAmount('tracker-1', today, null, -5);
    expect(service.trackers()[0]?.entries).toMatchObject([{ amount: 0 }]);
  });

  it('should add a tracker with its categories, but not one without a name', async () => {
    await setupApplication(aDashboard({ trackers: [] }));
    const service = TestBed.inject(TrackersService);
    await service.add({ ...draft, name: '  ' });
    await service.add(draft);
    expect(service.trackers()).toEqual([
      expect.objectContaining({
        name: 'Study',
        schedule: { kind: 'weekly', timesPerWeek: 3 },
        categories: [expect.objectContaining({ name: 'Maths' })],
      }),
    ]);
  });

  it('should keep the history when editing, and remove a tracker', async () => {
    const tracker = aTracker({ entries: ticks(days('2026-12-29')) });
    await setupApplication(aDashboard({ trackers: [tracker] }));
    const service = TestBed.inject(TrackersService);
    const { why, target, status } = tracker;
    await service.edit('tracker-1', {
      name: 'Yoga',
      why,
      target,
      status,
      timesPerWeek: 7,
      categories: [],
    });
    expect(service.trackers()).toEqual([{ ...tracker, name: 'Yoga' }]);
    await service.remove('tracker-1');
    expect(service.trackers()).toEqual([]);
  });

  it('should put a tracker where another one is', async () => {
    const trackers = ['a', 'b', 'c', 'd'].map((id) => aTracker({ id }));
    await setupApplication(aDashboard({ trackers }));
    const service = TestBed.inject(TrackersService);
    const ids = () => service.trackers().map((tracker) => tracker.id);
    await service.place('d', 'b');
    expect(ids()).toEqual(['a', 'd', 'b', 'c']);
    await service.place('a', 'b');
    expect(ids()).toEqual(['d', 'b', 'a', 'c']);
    await service.place('a', 'gone');
    expect(ids()).toEqual(['d', 'b', 'a', 'c']);
  });

  it('should ask for what is not paused, in its own order', async () => {
    const trackers = [
      aTracker({ id: 'a' }),
      aTracker({ id: 'paused', status: 'paused' }),
      aTracker({ id: 'focus', status: 'focus' }),
    ];
    await setupApplication(aDashboard({ trackers }));
    const service = TestBed.inject(TrackersService);
    expect(service.current().map((tracker) => tracker.id)).toEqual(['a', 'focus']);
  });

  it('should keep the place of a tracker when it is edited, until all are reset', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(TrackersService);
    const place = { column: 2, row: 0, columns: 6, rows: 12 };
    await service.arrange(new Map([['tracker-1', place]]));
    await service.edit('tracker-1', { ...draft, target: { kind: 'check' } });
    expect(service.trackers()[0]?.place).toEqual(place);
    await service.resetPlaces();
    expect(service.trackers()[0]?.place).toBeNull();
  });

  it('should give a new tracker the hue used least, and keep it when it moves', async () => {
    const trackers = [aTracker({ id: 'a', tone: 1 }), aTracker({ id: 'b', tone: 3 })];
    await setupApplication(aDashboard({ trackers }));
    const service = TestBed.inject(TrackersService);
    await service.add(draft);
    const added = service.trackers()[2]?.id ?? '';
    await service.place(added, 'a');
    expect(service.trackers()[0]?.id).toBe(added);
    expect([...service.tones().values()]).toEqual([2, 1, 3]);
  });
});
