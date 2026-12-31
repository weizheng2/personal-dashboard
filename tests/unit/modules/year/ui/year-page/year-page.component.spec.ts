import { TestBed } from '@angular/core/testing';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, aTracker, daysFrom, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { YearPage } from '@modules/year/ui/year-page/year-page.component';

describe('YearPage', () => {
  it('should add up the year shown', async () => {
    const tracker = aTracker({ entries: ticks(daysFrom('2025-12-30', '2026-01-02')) });
    await setupApplication(aDashboard({ trackers: [tracker] }));
    const fixture = TestBed.createComponent(YearPage);
    const page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toBe('2 good days');
    expect(page.querySelector('.months li')?.textContent).toContain('January: 2 good days');
    expect(page.querySelectorAll('.grid .day')).toHaveLength(365);
    expect(page.querySelectorAll('.grid [data-level="4"]')).toHaveLength(2);
    expect(page.querySelectorAll('.grid .month')).toHaveLength(12);

    page.querySelector('button')?.click();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toBe('2 good days');
    expect(page.querySelector('header p')?.textContent).toBe('In 2025');
    expect(page.querySelector('.months li')?.textContent).toContain('January: 0 good days');
    expect(page.querySelector('.totals')?.textContent).toContain('Best run ever: 4 days');
  });

  it('should show the scores in the grid and change one from the list', async () => {
    const log = { date: localDate('2026-12-20'), score: 9, recap: 'Snow' };
    await setupApplication(aDashboard({ days: [log] }));
    const fixture = TestBed.createComponent(YearPage);
    const page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(page.querySelectorAll('.grid [data-level="4"]')).toHaveLength(0);
    page.querySelectorAll<HTMLButtonElement>('.switch')[1]?.click();
    await fixture.whenStable();
    expect(page.querySelectorAll('.grid [data-level="4"]')).toHaveLength(1);

    page.querySelector<HTMLButtonElement>('app-day-list button')?.click();
    await fixture.whenStable();
    expect(page.querySelector('app-day-card h2')?.textContent).toBe('How was 20 Dec?');
  });
});
