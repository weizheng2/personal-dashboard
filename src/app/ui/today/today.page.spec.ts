import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@domain/dashboard';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { TodayPage } from './today.page';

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
