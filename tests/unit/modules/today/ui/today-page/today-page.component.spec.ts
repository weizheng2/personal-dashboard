import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { aDashboard, anEvent, aTracker } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TodayPage } from '@modules/today/ui/today-page/today-page.component';

async function open(
  dashboard: Dashboard,
): Promise<{ page: HTMLElement; fixture: ComponentFixture<TodayPage> }> {
  await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(TodayPage);
  await fixture.whenStable();
  return { page: fixture.nativeElement as HTMLElement, fixture };
}

describe('TodayPage', () => {
  it('should show the day and tick a habit', async () => {
    const { page, fixture } = await open(aDashboard());
    expect(page.querySelector('h1')?.textContent).toBe('Wednesday');

    const mark = page.querySelector<HTMLButtonElement>('.habit .mark');
    expect(mark?.getAttribute('aria-pressed')).toBe('false');
    mark?.click();
    await fixture.whenStable();
    expect(mark?.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('.habit')?.textContent).toContain('1-day streak');
  });

  it('should put the events of today on the run sheet', async () => {
    const { page } = await open(aDashboard({ events: [anEvent({ start: 15 * 60 })] }));
    const rows = [...page.querySelectorAll('app-run-sheet-card li')];
    expect(rows.map((row) => row.querySelector('.time')?.textContent)).toEqual(['15:00']);
    expect(page.querySelector('.next')?.textContent).toContain('in 40 min');
  });

  it('should only let a written priority be ticked', async () => {
    const { page, fixture } = await open(aDashboard());
    const card = page.querySelector('app-priorities-card');
    const tick = card?.querySelector<HTMLInputElement>('input[type=checkbox]');
    const title = card?.querySelector<HTMLInputElement>('.title');
    if (!tick || !title) throw new Error('The priorities are missing');
    expect(tick.disabled).toBe(true);
    title.value = 'Call home';
    title.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    tick.click();
    await fixture.whenStable();
    expect(card?.querySelector('.figure')?.textContent).toBe('1/3');
  });

  it('should ask for the focus first and leave out what is paused', async () => {
    const { page } = await open(
      aDashboard({
        trackers: [
          aTracker({ id: 'a', name: 'Read' }),
          aTracker({ id: 'b', name: 'Rest', status: 'paused' }),
          aTracker({ id: 'c', name: 'Study', status: 'focus' }),
        ],
      }),
    );
    const names = [...page.querySelectorAll('.habit .name')].map((name) => name.textContent);
    expect(names).toEqual(['Study', 'Read']);
  });

  it('should move on to the next step with an empty box', async () => {
    const steps = ['One', 'Two'].map((title) => ({ id: title, title, done: false }));
    const base = aDashboard();
    const { page, fixture } = await open({
      ...base,
      goals: base.goals.map((goal) => ({ ...goal, steps })),
    });
    page.querySelector<HTMLInputElement>('.step input')?.click();
    await fixture.whenStable();
    expect(page.querySelector('.step .name')?.textContent).toBe('Two');
    expect(page.querySelector<HTMLInputElement>('.step input')?.checked).toBe(false);
  });

  it('should undo a step ticked by mistake, even the last one', async () => {
    const { page, fixture } = await open(aDashboard());
    document.body.append(page);
    page.querySelector<HTMLInputElement>('.step input')?.click();
    await fixture.whenStable();
    expect(page.querySelector('.step')).toBeNull();
    const undo = page.querySelector<HTMLButtonElement>('.undo');
    expect(document.activeElement).toBe(undo);

    undo?.click();
    await fixture.whenStable();
    expect(page.querySelector('.step .name')?.textContent).toBe('Sow seeds');
    expect(document.activeElement).toBe(page.querySelector('.step input'));
    expect(page.querySelector('.undo')).toBeNull();
  });

  it('should invite you to start when there is nothing yet', async () => {
    const { page } = await open(aDashboard({ trackers: [], goals: [] }));
    expect(page.textContent).toContain('Add your first habit');
    expect(page.textContent).toContain('Add your first goal');
  });
});
