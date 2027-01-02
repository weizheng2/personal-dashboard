import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { StatsPage } from '@modules/stats/ui/stats-page/stats-page.component';
import { UNRATED } from '@modules/progress/domain/week-plan';
import { STATS_TABS, StatsTab } from '@modules/stats/ui/stats-tabs';
import { aDashboard, aTracker, days, daysFrom, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';

/** Sleep goes up and down, and the score follows it while coffee does the opposite. */
function connected(): Dashboard {
  const dates = daysFrom('2026-10-01', '2026-12-29');
  const amountOf = (index: number) => 5 + (index % 5);
  const entries = (amount: (index: number) => number) =>
    dates.map((date, index) => ({ date, amount: amount(index) }));
  return aDashboard({
    trackers: [
      aTracker({
        id: 'sleep',
        name: 'Sleep',
        target: { kind: 'atLeast', amount: 7, unit: 'hours', steps: [1] },
        entries: entries(amountOf),
      }),
      aTracker({
        id: 'coffee',
        name: 'Coffee',
        target: { kind: 'atMost', amount: 3, unit: 'cups', steps: [1] },
        entries: entries((index) => 10 - amountOf(index)),
      }),
    ],
    days: dates.map((date, index) => ({ date, score: amountOf(index), recap: '' })),
  });
}

async function open(
  tab: StatsTab,
  dashboard = connected(),
): Promise<{ page: HTMLElement; fixture: ComponentFixture<StatsPage> }> {
  await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(StatsPage);
  fixture.componentRef.setInput('tab', tab);
  await fixture.whenStable();
  return { page: fixture.nativeElement as HTMLElement, fixture };
}

function press(page: HTMLElement, text: string): void {
  const buttons = [...page.querySelectorAll('button')];
  buttons.find((button) => button.textContent.trim() === text)?.click();
}

describe('StatsPage', () => {
  it.each(STATS_TABS)('should say that there is nothing yet on %s', async (tab) => {
    const { page } = await open(tab, aDashboard());
    expect(page.textContent).toContain('Nothing to show yet');
  });

  it('should open the period in the address', async () => {
    const { page, fixture } = await open('trends');
    fixture.componentRef.setInput('period', 'month');
    fixture.componentRef.setInput('day', '2026-10-15');
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('October');
    press(page, 'Latest');
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('December');
  });

  it('should name its dates and go back in time', async () => {
    const { page, fixture } = await open('trends');
    const title = () => page.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim();
    const later = () => page.querySelector<HTMLButtonElement>('[aria-label="Next period"]');
    expect(title()).toBe('Oct to Dec 2026 to 29 Dec');
    expect(later()?.disabled).toBe(true);
    press(page, 'Year');
    await fixture.whenStable();
    expect(title()).toBe('2026 to 29 Dec');
    page.querySelector<HTMLButtonElement>('[aria-label="Previous period"]')?.click();
    await fixture.whenStable();
    expect(title()).toBe('2025');
    expect(page.textContent).toContain('Nothing was logged in this time');
    press(page, 'Latest');
    await fixture.whenStable();
    expect(title()).toBe('2026 to 29 Dec');
  });

  it('should show how two habits move together when they are chosen', async () => {
    const { page, fixture } = await open('connections');
    const cell = page.querySelector<HTMLButtonElement>('[aria-label="Coffee and Sleep: −1.00"]');
    cell?.click();
    await fixture.whenStable();
    expect(cell?.getAttribute('aria-pressed')).toBe('true');
    const detail = page.querySelector('.detail');
    expect(detail?.textContent).toContain('When Coffee is higher, Sleep tends to be lower');
    expect([...(detail?.querySelectorAll('.bars strong') ?? [])].map((b) => b.textContent)).toEqual(
      ['6 h', '8.5 h'],
    );

    press(page, 'Next day');
    await fixture.whenStable();
    expect(page.querySelector('.detail')?.textContent).toContain('No clear connection');
  });

  it('should tell what a day was with the arrow keys', async () => {
    const { page, fixture } = await open('trends');
    const plot = page.querySelector('app-line-chart [role=img]');
    plot?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();
    expect(page.querySelector('app-line-chart .shown')?.textContent).toContain('29 Dec');
    expect(page.querySelectorAll('app-trends-tab li')).toHaveLength(2);
  });

  it('should have a box for each day of a tick, and count those that were done', async () => {
    const entries = ticks(daysFrom('2026-12-27', '2026-12-29'));
    const { page } = await open('trends', aDashboard({ trackers: [aTracker({ entries })] }));
    expect(page.querySelector('app-trends-tab li .figure')?.textContent).toBe('3 days');
    const boxes = page.querySelector('app-done-days');
    expect(boxes?.getAttribute('aria-label')).toContain('done on 3 of 90 days');
    expect(boxes?.querySelectorAll('.day')).toHaveLength(90);
    expect(boxes?.querySelectorAll('.done')).toHaveLength(3);
  });

  it('should have a row for each habit by weekday', async () => {
    const { page } = await open('weekdays');
    const names = [...page.querySelectorAll('tbody th')].map((name) => name.textContent);
    expect(names).toEqual(['Day score', 'All habits', 'Sleep', 'Coffee']);
  });

  it('should show one part of life at a time, starting with happiness', async () => {
    const weeks = days('2026-12-07', '2026-12-14').map((monday) => ({
      monday,
      balance: { ...UNRATED, health: 6, happiness: 8 },
    }));
    const { page, fixture } = await open('life', { ...connected(), weeks });
    const lead = () => page.querySelector('app-life-tab .lead h2')?.textContent;
    const chosen = () => page.querySelector('app-life-tab [aria-pressed=true]')?.textContent;
    expect(page.querySelectorAll('app-line-chart')).toHaveLength(1);
    expect(page.querySelectorAll('app-life-tab li')).toHaveLength(3);
    expect(lead()).toBe('Happiness');

    page.querySelectorAll<HTMLButtonElement>('app-life-tab li button')[1]?.click();
    await fixture.whenStable();
    expect(lead()).toBe('Health');
    expect(chosen()).toContain('Health');
    expect(page.querySelector('app-life-tab .figure')?.textContent).toBe('6.0');
  });

  it('should show all parts of life together, with the ratings of a week', async () => {
    const weeks = days('2026-12-07', '2026-12-14').map((monday, index) => ({
      monday,
      balance: { ...UNRATED, health: 6 + index, happiness: 8 },
    }));
    const { page, fixture } = await open('life', { ...connected(), weeks });
    press(page, 'All together');
    await fixture.whenStable();
    const values = () =>
      [...page.querySelectorAll('app-life-tab .value')].map((value) => value.textContent);
    expect(page.querySelectorAll('app-line-chart .line')).toHaveLength(2);
    expect(values()).toEqual(['6.5', '8.0']);

    const plot = page.querySelector('app-line-chart [role=img]');
    for (const key of ['End', 'ArrowLeft']) {
      plot?.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    await fixture.whenStable();
    expect(page.querySelector('app-line-chart .shown')?.textContent).toBe('Week of 14 Dec');
    expect(values()).toEqual(['7', '8']);
  });

  it('should let a part of life stand out while its name is pointed at', async () => {
    const weeks = days('2026-12-07', '2026-12-14').map((monday) => ({
      monday,
      balance: { ...UNRATED, health: 6, happiness: 8 },
    }));
    const { page, fixture } = await open('life', { ...connected(), weeks });
    press(page, 'All together');
    await fixture.whenStable();
    const toneOf = (look: string) =>
      page.querySelector(`app-line-chart .line.${look}`)?.getAttribute('data-tone');
    const health = page.querySelectorAll('app-life-tab li button')[1];

    health?.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    expect(toneOf('strong')).toBe('health');
    expect(toneOf('faded')).toBe('happiness');
    expect([...page.querySelectorAll('app-line-chart .line')].at(-1)?.classList).toContain(
      'strong',
    );

    page.querySelector('app-life-tab ul')?.dispatchEvent(new MouseEvent('mouseleave'));
    await fixture.whenStable();
    expect(toneOf('faded')).toBeUndefined();
  });

  it('should show another part of life when happiness was not rated', async () => {
    const weeks = days('2026-12-07').map((monday) => ({
      monday,
      balance: { ...UNRATED, skills: 5 },
    }));
    const { page } = await open('life', { ...connected(), weeks });
    expect(page.querySelector('app-life-tab .lead h2')?.textContent).toBe('Skills');
  });

  it('should ask for a weekly review, and say how much a week a goal needs', async () => {
    const life = await open('life');
    expect(life.page.textContent).toContain('No weekly reviews');
    TestBed.resetTestingModule();
    const goals = await open('goals');
    expect(goals.page.querySelector('tbody th')?.textContent).toBe('Grow herbs');
  });
});
