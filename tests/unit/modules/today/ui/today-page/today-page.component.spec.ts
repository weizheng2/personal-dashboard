import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, anEvent, aTask } from '@tests/support/builders';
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

    const habit = page.querySelector<HTMLButtonElement>('.habit');
    expect(habit?.getAttribute('aria-pressed')).toBe('false');
    habit?.click();
    await fixture.whenStable();
    expect(habit?.getAttribute('aria-pressed')).toBe('true');
    expect(habit?.textContent).toContain('1-day streak');
  });

  it('should put events and due tasks on the run sheet and tick them', async () => {
    const today = localDate('2026-12-30');
    const { page, fixture } = await open(
      aDashboard({
        events: [anEvent({ start: 15 * 60 })],
        tasks: [aTask({ due: localDate('2026-12-28') }), aTask({ id: 'later', due: null })],
      }),
    );
    const sheet = page.querySelector('app-run-sheet-card');
    const rows = () => [...(sheet?.querySelectorAll('li') ?? [])];
    expect(rows().map((row) => row.querySelector('.time')?.textContent)).toEqual(['15:00', 'Due']);
    expect(rows()[1]?.querySelector('.late')?.textContent).toBe('28 Dec');
    expect(page.querySelector('.next')?.textContent).toContain('in 40 min');

    rows()[0]?.querySelector('input')?.click();
    rows()[1]?.querySelector('input')?.click();
    await fixture.whenStable();
    expect(sheet?.querySelector('.card-title p')?.textContent).toBe('2 of 2 done');
    const { events, tasks } = TestBed.inject(DashboardStore).dashboard();
    expect(events[0]?.doneDays).toEqual([today]);
    expect(tasks[0]).toMatchObject({ status: 'done', doneOn: today });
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

  it('should count water and start sleep at a likely number', async () => {
    const { page, fixture } = await open(aDashboard());
    page.querySelector<HTMLButtonElement>('[aria-label="One glass more"]')?.click();
    page.querySelector<HTMLButtonElement>('[aria-label="Half an hour more"]')?.click();
    await fixture.whenStable();
    page.querySelector<HTMLButtonElement>('[aria-label="Half an hour less"]')?.click();
    await fixture.whenStable();
    const figures = [...page.querySelectorAll('app-tracker-cards .figure')];
    expect(figures.map((figure) => figure.textContent)).toEqual(['1', '6.5', '0']);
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
    const { page } = await open(aDashboard({ habits: [], goals: [] }));
    expect(page.textContent).toContain('Add your first habit');
    expect(page.textContent).toContain('Add your first goal');
  });
});
