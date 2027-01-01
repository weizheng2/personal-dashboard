import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { aDashboard, aTracker, days, ticks } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import { setupApplication } from '@tests/support/setup-application';
import { quoteOn } from '@modules/today/domain/quote';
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
    expect(page.querySelector('blockquote')?.textContent).toBe(
      quoteOn(localDate('2026-12-30')).text,
    );

    const mark = page.querySelector<HTMLButtonElement>('app-habit-card .mark');
    expect(mark?.getAttribute('aria-pressed')).toBe('false');
    mark?.click();
    await fixture.whenStable();
    expect(mark?.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('app-habit-card')?.textContent).toContain('1 day in a row');
  });

  it('should add a step or the whole minimum to a habit in focus', async () => {
    const target = { kind: 'atLeast', amount: 25, unit: 'pages', step: 15 } as const;
    const { page, fixture } = await open(
      aDashboard({ trackers: [aTracker({ target, status: 'focus' })] }),
    );
    const [step, whole] = page.querySelectorAll<HTMLButtonElement>('.more');
    expect([step, whole].map((button) => button?.textContent.trim())).toEqual(['+15', '+25']);
    whole?.click();
    await fixture.whenStable();
    expect(page.querySelector('app-tracker-log p')?.textContent).toContain('25 of 25 pages');
    expect(page.querySelector('.done-today')?.textContent).toBe('1/1');
  });

  it('should log minutes of each category, in hours from one hour on', async () => {
    const tracker = aTracker({
      status: 'focus',
      target: { kind: 'atLeast', amount: 30, unit: 'min', step: 15 },
      categories: [
        { id: 'maths', name: 'Maths' },
        { id: 'art', name: 'Art' },
      ],
    });
    const { page, fixture } = await open(aDashboard({ trackers: [tracker] }));
    const more = [...page.querySelectorAll<HTMLButtonElement>('.more')];
    expect(more.map((button) => button.textContent.trim())).toEqual(['+5', '+10', '+30']);
    more[2]?.click();
    await fixture.whenStable();
    const category = page.querySelector('select');
    if (!category) throw new Error('The categories are missing');
    category.value = 'art';
    category.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const field = page.querySelector<HTMLInputElement>('.stepper input');
    if (!field) throw new Error('The field is missing');
    const type = async (value: string) => {
      field.value = value;
      field.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };
    await type('70');
    expect(field.value).toBe('1h10');
    expect(page.querySelector('.split')?.textContent).toBe('Maths 30 min, Art 1 h 10 min');
    expect(page.querySelector('app-tracker-log p')?.textContent).toContain('1 h 40 min of 30 min');
    await type('a while');
    expect(field.value).toBe('1h10');
  });

  it('should move and resize habits while editing, with the keyboard too', async () => {
    const trackers = [
      aTracker({ id: 'a', name: 'Study', status: 'focus' }),
      aTracker({ id: 'b', name: 'Read' }),
    ];
    const { page, fixture } = await open(aDashboard({ trackers }));
    document.body.append(page);
    const names = () =>
      [...page.querySelectorAll('app-habit-card .name')].map((n) => n.textContent);
    const press = async (selector: string, key: string) => {
      page.querySelector(selector)?.dispatchEvent(new KeyboardEvent('keydown', { key }));
      await fixture.whenStable();
    };
    const click = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text)?.click();
      await fixture.whenStable();
    };
    expect(page.querySelector('.mover, .edge')).toBeNull();
    await click('Habits layout');
    await press('[data-habit=a] .mover', 'ArrowRight');
    expect(names()).toEqual(['Read', 'Study']);
    expect(document.activeElement).toBe(page.querySelector('[data-habit=a] .mover'));

    const size = (side: string) =>
      Number(page.querySelector(`[data-habit=b] .edge.${side}`)?.getAttribute('aria-valuenow'));
    await press('[data-habit=b] .edge.right', 'ArrowLeft');
    await press('[data-habit=b] .edge.bottom', 'ArrowDown');
    expect([size('right'), size('bottom')]).toEqual([3, 6]);
    await press('[data-habit=b] .edge.right', 'ArrowRight');
    await press('[data-habit=b] .edge.left', 'ArrowRight');
    expect(size('left')).toBe(3);
    await click('Reset layout');
    expect([size('right'), size('bottom')]).toEqual([4, 5]);
    expect(names()).toEqual(['Study', 'Read']);
    await click('Done');
    expect(page.querySelector('.mover, .edge')).toBeNull();
    page.remove();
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

  it('should show the habits in their own order and leave out what is paused', async () => {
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
    expect(names).toEqual(['Read', 'Study']);
    expect(page.querySelector('.large .name')?.textContent).toBe('Study');
    expect(page.querySelector('.left dd')?.textContent).toBe('Read, Study');
  });

  it('should move on to the next step with an empty box', async () => {
    const steps = ['One', 'Two'].map((title) => ({ id: title, title, done: false }));
    const base = aDashboard();
    const { page, fixture } = await open({
      ...base,
      goals: base.goals.map((goal) => ({ ...goal, measure: { kind: 'steps' as const, steps } })),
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

  it('should show how the last days went, with the recap of each', async () => {
    const { page } = await open(
      aDashboard({
        trackers: [aTracker({ entries: ticks(days('2026-12-27', '2026-12-29')) })],
        days: [
          { date: localDate('2026-12-27'), score: 6.5, recap: 'Rain' },
          { date: localDate('2026-12-29'), score: null, recap: 'Sun' },
        ],
      }),
    );
    const chart = page.querySelector('app-last-days');
    expect(chart?.querySelectorAll('button')).toHaveLength(14);
    const day = chart?.querySelector('[data-day="2026-12-27"]');
    expect(day?.querySelector<HTMLElement>('.dot.score')?.style.bottom).toBe('65%');
    // One day with a score, then a gap: nothing to draw a line to.
    expect(chart?.querySelector('path.score')?.getAttribute('d')).toBe('M10.5 35');
    expect(day?.getAttribute('title')).toBe('27 Dec: score 6.5, 1 of 1 habits\nRain');
  });

  it('should change the score of yesterday and go back to today', async () => {
    const { page, fixture } = await open(aDashboard());
    document.body.append(page);
    page.querySelector<HTMLButtonElement>('[data-day="2026-12-29"]')?.click();
    await fixture.whenStable();
    const title = () => page.querySelector('app-day-card h2')?.textContent;
    const score = page.querySelector<HTMLInputElement>('.score input');
    if (!score) throw new Error('The score is missing');
    expect(title()).toBe('How was yesterday?');
    expect(document.activeElement).toBe(score);
    score.value = '6';
    score.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(page.querySelector('[data-day="2026-12-29"]')?.ariaLabel).toContain('score 6');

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
