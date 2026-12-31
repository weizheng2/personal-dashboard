import { TestBed } from '@angular/core/testing';
import { aDashboard, aTracker, daysFrom, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { MonthPage } from '@modules/month/ui/month-page/month-page.component';

describe('MonthPage', () => {
  it('should compare the habits with the month before and score a day', async () => {
    const entries = ticks([
      ...daysFrom('2026-11-01', '2026-11-15'),
      ...daysFrom('2026-12-01', '2026-12-30'),
    ]);
    const { store } = await setupApplication(aDashboard({ trackers: [aTracker({ entries })] }));
    const fixture = TestBed.createComponent(MonthPage);
    const page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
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
});
