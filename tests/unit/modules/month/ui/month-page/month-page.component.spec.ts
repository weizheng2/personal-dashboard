import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { MonthPage } from '@modules/month/ui/month-page/month-page.component';

async function open(dashboard: Dashboard) {
  const { store } = await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(MonthPage);
  const page = fixture.nativeElement as HTMLElement;
  document.body.append(page);
  await fixture.whenStable();
  const box = (row: number, date: string) =>
    page.querySelector<HTMLButtonElement>(`[data-box="${row} ${date}"]`);
  return { page, fixture, store, box };
}

describe('MonthPage', () => {
  it('should compare the habits with the month before and score a day', async () => {
    const entries = ticks([
      ...daysFrom('2026-11-01', '2026-11-15'),
      ...daysFrom('2026-12-01', '2026-12-30'),
    ]);
    const { page, fixture, store } = await open(aDashboard({ trackers: [aTracker({ entries })] }));
    expect(page.querySelector('h1')?.textContent).toBe('December');
    expect(page.querySelector('app-month-habits dd')?.textContent.trim()).toBe('100% +50');
    expect(page.querySelectorAll('app-month-habits li .kept')).toHaveLength(30);
    expect(page.querySelector<HTMLButtonElement>('[data-day="2026-12-31"]')?.disabled).toBe(true);
    expect(page.querySelector('app-day-card h2')?.textContent).toBe('How was today?');

    page.querySelector<HTMLButtonElement>('[aria-label="Previous month"]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toBe('November');
    expect(page.querySelector('app-day-card')).toBeNull();

    page.querySelector<HTMLButtonElement>('[data-day="2026-11-05"]')?.click();
    await fixture.whenStable();
    const score = page.querySelector<HTMLInputElement>('app-day-card input');
    if (!score) throw new Error('The score is missing');
    score.value = '7.5';
    score.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(store.dashboard().days).toEqual([{ date: '2026-11-05', score: 7.5, recap: '' }]);
    expect(page.querySelector('[data-day="2026-11-05"] .score')?.textContent).toBe('7.5');
  });

  it('should correct a tick on a past day, but not on a future one', async () => {
    const tracker = aTracker({ entries: ticks(days('2026-12-27', '2026-12-29')) });
    const { fixture, store, box } = await open(aDashboard({ trackers: [tracker] }));
    box(0, '2026-12-28')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers[0]?.entries).toEqual(
      ticks(daysFrom('2026-12-27', '2026-12-29')),
    );
    expect(box(0, '2026-12-31')?.disabled).toBe(true);
  });

  it('should correct the amount of a category on a past day', async () => {
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 25, unit: 'min', step: 15 },
      categories: [{ id: 'maths', name: 'Maths' }],
    });
    const { page, fixture, store, box } = await open(aDashboard({ trackers: [tracker] }));
    expect(page.querySelector('app-tracker-log')).toBeNull();
    box(0, '2026-12-29')?.click();
    await fixture.whenStable();
    const amount = page.querySelector<HTMLInputElement>('app-tracker-log input');
    if (!amount) throw new Error('The amount is missing');
    amount.value = '40';
    amount.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(page.querySelector('app-tracker-log p')?.textContent.trim()).toBe(
      'Yesterday: 40 of 25 min',
    );
    expect(store.dashboard().trackers[0]?.entries).toEqual([
      { date: '2026-12-29', categoryId: 'maths', amount: 40 },
    ]);

    box(0, '2026-12-29')?.click();
    await fixture.whenStable();
    expect(page.querySelector('app-tracker-log')).toBeNull();
  });

  it('should open a past day on the category that was logged', async () => {
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 25, unit: 'min', step: 15 },
      categories: [
        { id: 'maths', name: 'Maths' },
        { id: 'physics', name: 'Physics' },
      ],
      entries: [{ date: localDate('2026-12-29'), categoryId: 'physics', amount: 10 }],
    });
    const { page, fixture, box } = await open(aDashboard({ trackers: [tracker] }));
    box(0, '2026-12-29')?.click();
    await fixture.whenStable();
    expect(page.querySelector('select')?.value).toBe('physics');
    page.querySelector<HTMLButtonElement>('app-tracker-log .more')?.click();
    await fixture.whenStable();
    expect(page.querySelector('select')?.value).toBe('physics');
    expect(page.querySelector<HTMLInputElement>('app-tracker-log input')?.value).toBe('25');
  });

  it('should have one tab stop for each habit and move with the arrow keys', async () => {
    const trackers = [aTracker({ id: 'a' }), aTracker({ id: 'b' })];
    const { page, fixture, box } = await open(aDashboard({ trackers }));
    const press = (key: string) =>
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    box(0, '2026-12-30')?.focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(box(0, '2026-12-30'));
    press('ArrowLeft');
    press('ArrowDown');
    expect(document.activeElement).toBe(box(1, '2026-12-29'));
    await fixture.whenStable();
    expect(page.querySelectorAll('[data-box][tabindex="0"]')).toHaveLength(2);
  });
});
