import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { aDashboard, aGoal, aTracker, days, ticks } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import { setupApplication } from '@tests/support/setup-application';
import { TrackersService } from '@modules/trackers/application/trackers.service';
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

  it('should add any of the amounts chosen for a habit', async () => {
    const target = { kind: 'atLeast', amount: 25, unit: 'pages', steps: [15, 25] } as const;
    const { page, fixture } = await open(aDashboard({ trackers: [aTracker({ target })] }));
    const [step, whole] = page.querySelectorAll<HTMLButtonElement>('.more');
    expect([step, whole].map((button) => button?.textContent.trim())).toEqual(['+15', '+25']);
    whole?.click();
    await fixture.whenStable();
    expect(page.querySelector('app-tracker-log p')?.textContent).toContain('25 / 25 pages');
  });

  it('should log minutes of each category, in hours from one hour on', async () => {
    const tracker = aTracker({
      status: 'focus',
      target: { kind: 'atLeast', amount: 30, unit: 'min', steps: [5, 10, 30] },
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
    expect(page.querySelector('app-tracker-log p')?.textContent).toContain('1 h 40 min / 30 min');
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
    page.querySelector<HTMLButtonElement>('[aria-label="Edit layout"]')?.click();
    await fixture.whenStable();
    await press('[data-habit=a] .mover', 'ArrowRight');
    expect(names()).toEqual(['Read', 'Study']);
    expect(document.activeElement).toBe(page.querySelector('[data-habit=a] .mover'));

    const size = (side: string) =>
      Number(page.querySelector(`[data-habit=b] .edge.${side}`)?.getAttribute('aria-valuenow'));
    await press('[data-habit=b] .edge.right', 'ArrowLeft');
    await press('[data-habit=b] .edge.bottom', 'ArrowDown');
    expect([size('right'), size('bottom')]).toEqual([5, 5]);
    await press('[data-habit=b] .edge.right', 'ArrowRight');
    await press('[data-habit=b] .edge.left', 'ArrowRight');
    expect(size('left')).toBe(5);
    await click('Reset layout');
    expect([size('right'), size('bottom')]).toEqual([6, 4]);
    expect(names()).toEqual(['Study', 'Read']);
    await click('Done');
    expect(page.querySelector('.mover, .edge')).toBeNull();
    page.remove();
  });

  it('should have its own layout on a phone, which leaves the wide one alone', async () => {
    const query = { matches: true, addEventListener: () => undefined };
    vi.stubGlobal('matchMedia', () => query);
    const trackers = [aTracker({ id: 'a', name: 'Study' }), aTracker({ id: 'b', name: 'Read' })];
    const { page, fixture } = await open(aDashboard({ trackers }));
    const names = () =>
      [...page.querySelectorAll('app-habit-card .name')].map((n) => n.textContent);
    const click = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(selector)?.click();
      await fixture.whenStable();
    };
    await click('[aria-label="Edit layout"]');
    await click('[data-habit=a] .sizer');
    const stored = () => TestBed.inject(TrackersService).trackers();
    expect(stored().map(({ phonePlace }) => phonePlace?.columns)).toEqual([12, 6]);
    const press = async (selector: string, key: string) => {
      page.querySelector(selector)?.dispatchEvent(new KeyboardEvent('keydown', { key }));
      await fixture.whenStable();
    };
    await press('[data-habit=b] .mover', 'ArrowUp');
    expect(names()).toEqual(['Read', 'Study']);
    await press('[data-habit=b] .sizer', 'ArrowDown');
    expect(stored()[1]?.phonePlace).toEqual({ column: 6, row: 0, columns: 6, rows: 8 });
    expect(stored().map(({ place }) => place)).toEqual([null, null]);
    [...page.querySelectorAll('button')]
      .find((button) => button.textContent.trim() === 'Reset layout')
      ?.click();
    await fixture.whenStable();
    expect(names()).toEqual(['Study', 'Read']);
    vi.unstubAllGlobals();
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
    expect(page.querySelector('app-day-card [role=status]')?.textContent.trim()).toBe('Copied');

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
  });

  it('should show one goal with its last why, and let you choose another that is left', async () => {
    const goals = [
      aGoal({ whys: ['They taste good', 'Cooking is time together'] }),
      aGoal({ id: 'goal-2', title: 'Swim', measure: { kind: 'once', done: true } }),
      aGoal({ id: 'goal-3', title: 'Paint', whys: ['It is calm'] }),
    ];
    const { page, fixture } = await open(aDashboard({ goals }));
    const line = page.querySelector('app-goal-line');
    expect(line?.textContent).toContain('50%');
    expect(line?.querySelector('.shown')?.textContent).toBe('Cooking is time together');

    const select = line?.querySelector('select');
    if (!select) throw new Error('The goals are missing');
    expect([...select.options].map(({ text }) => text)).toEqual(['Grow herbs', 'Paint']);
    select.value = 'goal-3';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(line?.querySelector('.why')?.textContent).toBe('It is calm');
    expect(select.value).toBe('goal-3');
  });

  it('should show the last why of the goal, and another when it is chosen', async () => {
    const goals = [
      aGoal({ id: 'goal-1', whys: ['It tastes better', 'It is fresh'] }),
      aGoal({ id: 'goal-2', title: 'Paint', whys: ['It is calm'] }),
    ];
    const { page, fixture } = await open(aDashboard({ goals }));
    const shown = () => page.querySelector('app-goal-line .shown')?.textContent;
    expect(shown()).toBe('It is fresh');
    page.querySelector<HTMLButtonElement>('[aria-label="Why 1"]')?.click();
    await fixture.whenStable();
    expect(shown()).toBe('It tastes better');

    const select = page.querySelector<HTMLSelectElement>('app-goal-line select');
    if (!select) throw new Error('The goals are missing');
    select.value = 'goal-2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(shown()).toBe('It is calm');
    expect(page.querySelector('[aria-label="Why 1"]')).toBeNull();
  });

  it('should finish a goal to do once, and undo it', async () => {
    const goals = [aGoal({ title: 'Swim', measure: { kind: 'once', done: false } })];
    const { page, fixture } = await open(aDashboard({ goals }));
    const click = async (selector: string) => {
      page.querySelector<HTMLButtonElement>(`app-goal-line ${selector}`)?.click();
      await fixture.whenStable();
    };
    await click('.tick');
    expect(page.querySelector('app-goal-line .goal')).toBeNull();
    expect(page.querySelector('app-goal-line')?.textContent).toContain('Done: Swim');
    await click('.undo');
    expect(page.querySelector('app-goal-line .name')?.textContent).toBe('Swim');
  });

  it('should not offer a choice when one goal is left', async () => {
    const { page } = await open(aDashboard());
    expect(page.querySelector('app-goal-line .name')?.textContent).toBe('Grow herbs');
    expect(page.querySelector('app-goal-line select')).toBeNull();
  });

  it('should invite you to start when there is nothing yet', async () => {
    const { page } = await open(aDashboard({ trackers: [], goals: [] }));
    expect(page.textContent).toContain('Add your first habit');
    expect(page.textContent).toContain('Add your first goal');
  });
});
