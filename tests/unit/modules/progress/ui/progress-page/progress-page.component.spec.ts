import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { ProgressPage } from '@modules/progress/ui/progress-page/progress-page.component';

async function open(dashboard: Dashboard, kind = 'month') {
  const { store } = await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(ProgressPage);
  fixture.componentRef.setInput('kind', kind);
  const page = fixture.nativeElement as HTMLElement;
  document.body.append(page);
  await fixture.whenStable();
  const box = (row: number, date: string) =>
    page.querySelector<HTMLButtonElement>(`[data-box="${row} ${date}"]`);
  return { page, fixture, store, box };
}

describe('ProgressPage', () => {
  it('should compare the habits with the month before and score a day', async () => {
    const entries = ticks([
      ...daysFrom('2026-11-01', '2026-11-15'),
      ...daysFrom('2026-12-01', '2026-12-30'),
    ]);
    const { page, fixture, store } = await open(aDashboard({ trackers: [aTracker({ entries })] }));
    expect(page.querySelector('h1')?.textContent).toContain('December');
    expect(page.querySelector('app-period-habits dd')?.textContent.trim()).toMatch(
      /^100%\s*\+50%$/,
    );
    expect(page.querySelectorAll('app-period-habits li [data-level="4"]')).toHaveLength(30);
    expect(page.querySelector<HTMLButtonElement>('[data-day="2026-12-31"]')?.disabled).toBe(true);
    expect(page.querySelector('app-day-card h2')?.textContent).toBe('How was today?');

    page.querySelector<HTMLButtonElement>('[aria-label="Previous month"]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('November');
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

  it('should keep the period in the address, and ignore a day that makes no sense', async () => {
    await setupApplication(aDashboard(), undefined, [
      provideRouter(
        [{ path: 'progress/:kind', component: ProgressPage }],
        withComponentInputBinding(),
      ),
    ]);
    const harness = await RouterTestingHarness.create('/progress/month?day=2026-11-05');
    const page = harness.routeNativeElement;
    const title = () => page?.querySelector('h1')?.textContent;
    const press = async (label: string) => {
      page?.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)?.click();
      await harness.fixture.whenStable();
    };
    expect(title()).toContain('November');
    await press('Previous month');
    expect(TestBed.inject(Router).url).toBe('/progress/month?day=2026-10-01');
    await press('Next month');
    await press('Next month');
    expect(title()).toContain('December');
    expect(TestBed.inject(Router).url).toBe('/progress/month');

    for (const day of ['2027-05-01', 'nonsense']) {
      await harness.navigateByUrl(`/progress/month?day=${day}`);
      expect(title()).toContain('December');
    }
  });

  it('should show what went up and down since the week before', async () => {
    const { page } = await open(
      aDashboard({
        trackers: [aTracker({ entries: ticks(daysFrom('2026-12-21', '2026-12-28')) })],
        days: [
          { date: localDate('2026-12-22'), score: 6.1, recap: '' },
          { date: localDate('2026-12-29'), score: 7.6, recap: '' },
        ],
      }),
      'week',
    );
    const tags = [...page.querySelectorAll('.facts .tag')];
    expect(tags.map((tag) => [tag.textContent, tag.classList.contains('good')])).toEqual([
      ['+1.5', true],
      ['−50%', false],
    ]);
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
      target: { kind: 'atLeast', amount: 25, unit: 'min', steps: [15] },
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
    expect(page.querySelector('app-tracker-log p')?.textContent.trim()).toMatch(
      /^Yesterday:\s*40 \/ 25 min$/,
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
      target: { kind: 'atLeast', amount: 25, unit: 'min', steps: [15] },
      categories: [
        { id: 'maths', name: 'Maths' },
        { id: 'physics', name: 'Physics' },
      ],
      entries: [{ date: localDate('2026-12-29'), categoryId: 'physics', amount: 10 }],
    });
    const { page, fixture, box } = await open(aDashboard({ trackers: [tracker] }));
    const chosen = () => page.querySelector('select')?.value;
    box(0, '2026-12-29')?.click();
    await fixture.whenStable();
    expect(chosen()).toBe('physics');
    page.querySelector<HTMLButtonElement>('app-tracker-log .more')?.click();
    await fixture.whenStable();
    expect(chosen()).toBe('physics');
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

  it('should show the amounts of a week and save its review', async () => {
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 25, unit: 'min', steps: [15] },
      entries: [{ date: localDate('2026-12-29'), categoryId: null, amount: 10 }],
    });
    const { page, fixture, store, box } = await open(aDashboard({ trackers: [tracker] }), 'week');
    expect(page.querySelectorAll('[data-box]')).toHaveLength(7);
    expect(box(0, '2026-12-29')?.textContent.trim()).toBe('10');

    page.querySelector<HTMLButtonElement>('[aria-label="Previous week"]')?.click();
    await fixture.whenStable();
    expect(page.querySelectorAll('app-balance-radar .dot')).toHaveLength(0);
    const rating = page.querySelector<HTMLInputElement>('input[type=range]');
    if (!rating) throw new Error('The sliders are missing');
    rating.value = '7';
    rating.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(store.dashboard().weeks).toMatchObject([
      { monday: '2026-12-21', balance: { career: 7 } },
    ]);
    expect(page.querySelector('app-weekly-review')?.textContent).toContain('7.0 average');
    expect(page.querySelectorAll('app-balance-radar .dot')).toHaveLength(1);

    fixture.componentRef.setInput('kind', 'year');
    await fixture.whenStable();
    expect(page.querySelector('app-weekly-review input')).toBeNull();
    expect(page.querySelector('app-weekly-review')?.textContent).toContain('over 1 week');
  });

  it('should show a year of boxes for each habit, and its scores', async () => {
    const tracker = aTracker({ entries: ticks(daysFrom('2025-12-30', '2026-01-02')) });
    const log = { date: localDate('2026-12-20'), score: 9, recap: 'Snow' };
    const { page, fixture, box } = await open(
      aDashboard({ trackers: [tracker], days: [log] }),
      'year',
    );
    expect(page.querySelectorAll('[data-box]')).toHaveLength(365);
    expect(page.querySelectorAll('[data-box][data-level="4"]')).toHaveLength(2);
    expect(page.querySelector('dl:not(.facts)')?.textContent).toContain('Best streak2 days');
    expect(page.querySelectorAll('app-year-scores .grid [data-level="4"]')).toHaveLength(1);
    box(0, '2026-12-30')?.focus();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(document.activeElement).toBe(box(0, '2026-12-23'));

    page.querySelector<HTMLButtonElement>('[aria-label="Previous year"]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('2025');
    expect(page.querySelectorAll('[data-box][data-level="4"]')).toHaveLength(2);
  });
});
