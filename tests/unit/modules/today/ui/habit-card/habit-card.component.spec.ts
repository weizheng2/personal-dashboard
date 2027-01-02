import { TestBed } from '@angular/core/testing';
import { HabitCard } from '@modules/today/ui/habit-card/habit-card.component';
import { Tracker } from '@modules/trackers/domain/tracker';
import { aDashboard, aTracker, days, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';

async function open(tracker: Tracker) {
  await setupApplication(aDashboard({ trackers: [tracker] }));
  const fixture = TestBed.createComponent(HabitCard);
  fixture.componentRef.setInput('tracker', tracker);
  await fixture.whenStable();
  const card = fixture.nativeElement as HTMLElement;
  const log = async (next: Tracker) => {
    fixture.componentRef.setInput('tracker', next);
    await fixture.whenStable();
  };
  return { card, log };
}

describe('HabitCard', () => {
  it('should cheer when it gets done, and not when it already was', async () => {
    const done = aTracker({ entries: ticks(days('2026-12-30')) });
    const { card, log } = await open(aTracker());
    expect(card.classList).not.toContain('done');
    await log(done);
    expect([...card.classList]).toEqual(expect.arrayContaining(['done', 'cheer']));
    expect(card.querySelector('.check')?.textContent).toContain('Done today');
    await log({ ...done });
    expect(card.classList).not.toContain('cheer');
  });

  it('should be quiet without a cheer when the page opens on a done habit', async () => {
    const { card } = await open(aTracker({ entries: ticks(days('2026-12-30')) }));
    expect(card.classList).toContain('done');
    expect(card.classList).not.toContain('cheer');
  });

  it('should not be done under a limit, as more can still come', async () => {
    const { card } = await open(
      aTracker({
        target: { kind: 'atMost', amount: 2, unit: 'cups', steps: [1] },
        entries: ticks(days('2026-12-30')),
      }),
    );
    expect(card.classList).not.toContain('done');
  });

  it.each([
    ['2026-12-28', "Don't miss two days"],
    ['2026-12-25', 'Missed 4 days'],
  ])('should warn when the last day was %s, until it is done', async (last, text) => {
    const { card, log } = await open(aTracker({ entries: ticks(days(last)) }));
    expect(card.classList).toContain('at-risk');
    expect(card.querySelector('.tag')?.textContent).toBe(text);
    await log(aTracker({ entries: ticks(days(last, '2026-12-30')) }));
    expect(card.classList).not.toContain('at-risk');
    expect(card.querySelector('.tag')).toBeNull();
  });
});
