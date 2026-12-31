import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { aDashboard, anEvent, aTracker, days, ticks } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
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

    const mark = page.querySelector<HTMLButtonElement>('app-habit-card .mark');
    expect(mark?.getAttribute('aria-pressed')).toBe('false');
    mark?.click();
    await fixture.whenStable();
    expect(mark?.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('app-habit-card')?.textContent).toContain('1 day in a row');
  });

  it('should put the events of today on the calendar', async () => {
    const { page } = await open(aDashboard({ events: [anEvent({ start: 15 * 60 })] }));
    const rows = [...page.querySelectorAll('app-calendar-card li')];
    expect(rows.map((row) => row.querySelector('.time')?.textContent)).toEqual(['15:00']);
    expect(page.querySelector('.next')?.textContent).toContain('in 40 min');
  });

  it('should add a step or the whole minimum to a habit in focus', async () => {
    const target = { kind: 'atLeast', amount: 25, unit: 'min', step: 15 } as const;
    const { page, fixture } = await open(
      aDashboard({ trackers: [aTracker({ target, status: 'focus' })] }),
    );
    const [step, whole] = page.querySelectorAll<HTMLButtonElement>('.more');
    expect([step, whole].map((button) => button?.textContent.trim())).toEqual(['+15', '+25']);
    whole?.click();
    await fixture.whenStable();
    expect(page.querySelector('app-tracker-log p')?.textContent).toContain('25 of 25 min');
    expect(page.querySelector('.done-today')?.textContent).toBe('1 of 1');
  });

  it('should score the day, take the score back and copy the recap', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const tracker = aTracker({ status: 'focus', entries: ticks(days('2026-12-29', '2026-12-30')) });
    const { page, fixture } = await open(aDashboard({ trackers: [tracker] }));
    const score = page.querySelector<HTMLInputElement>('.score input');
    if (!score) throw new Error('The score is missing');
    const rate = async (value: string) => {
      score.value = value;
      score.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };
    await rate('11');
    expect(score.value).toBe('10');
    await rate('7.5');

    const recap = page.querySelector('textarea');
    if (!recap) throw new Error('The recap is missing');
    recap.value = 'A calm day.';
    recap.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    page.querySelector<HTMLButtonElement>('.copy')?.click();
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith(
      'Wednesday 30 December\n1 of 1 habits done\nStretch: done, 2-day streak\nThe day: 7.5/10\n\nA calm day.',
    );
    expect(page.querySelector('app-day-card [role=status]')?.textContent).toBe('Copied');

    await rate('');
    expect(score.value).toBe('');
    vi.unstubAllGlobals();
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
    const names = [...page.querySelectorAll('app-habit-card .name')].map(
      (name) => name.textContent,
    );
    expect(names).toEqual(['Study', 'Read']);
    expect(page.querySelector('.large .name')?.textContent).toBe('Study');
    expect(page.querySelector('.left dd')?.textContent).toBe('Study, Read');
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

  it('should list the scores and recaps of earlier days, newest first', async () => {
    const { page } = await open(
      aDashboard({
        days: [
          { date: localDate('2026-12-20'), score: 6.5, recap: 'Rain' },
          { date: localDate('2026-12-29'), score: null, recap: 'Sun' },
          { date: localDate('2026-12-30'), score: 8, recap: '' },
        ],
      }),
    );
    const rows = [...page.querySelectorAll('app-day-list button')].map((row) =>
      [...row.children].map((cell) => cell.textContent),
    );
    expect(rows).toHaveLength(5);
    expect(rows[0]).toEqual(['–', 'Yesterday', 'Sun']);
    expect(rows[1]).toEqual(['–', '28 Dec', 'Nothing written yet']);
  });

  it('should change the score of yesterday and go back to today', async () => {
    const { page, fixture } = await open(aDashboard());
    document.body.append(page);
    page.querySelector<HTMLButtonElement>('app-day-list button')?.click();
    await fixture.whenStable();
    const title = () => page.querySelector('app-day-card h2')?.textContent;
    const score = page.querySelector<HTMLInputElement>('.score input');
    if (!score) throw new Error('The score is missing');
    expect(title()).toBe('How was yesterday?');
    expect(document.activeElement).toBe(score);
    score.value = '6';
    score.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(page.querySelector('app-day-list .score')?.textContent).toBe('6');

    [...page.querySelectorAll<HTMLButtonElement>('app-day-card button')].at(-1)?.click();
    await fixture.whenStable();
    expect(title()).toBe('How was today?');
    expect(score.value).toBe('');
    page.remove();
  });

  it('should invite you to start when there is nothing yet', async () => {
    const { page } = await open(aDashboard({ trackers: [], goals: [] }));
    expect(page.textContent).toContain('Add your first habit');
    expect(page.textContent).toContain('Add your first goal');
  });
});
