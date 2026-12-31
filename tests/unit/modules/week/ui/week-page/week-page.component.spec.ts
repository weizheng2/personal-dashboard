import { TestBed } from '@angular/core/testing';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, anEvent, aTask } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { WeekPage } from '@modules/week/ui/week-page/week-page.component';

async function open(dashboard: Dashboard) {
  const { store } = await setupApplication(dashboard);
  const fixture = TestBed.createComponent(WeekPage);
  const page = fixture.nativeElement as HTMLElement;
  document.body.append(page);
  await fixture.whenStable();
  const press = async (text: string) => {
    [...page.querySelectorAll('button')]
      .find((b) => (b.ariaLabel ?? b.textContent.trim()).startsWith(text))
      ?.click();
    await fixture.whenStable();
  };
  const openEvent = async () => {
    page.querySelector<HTMLButtonElement>('[data-event]')?.click();
    await fixture.whenStable();
  };
  const day = (index: number) => page.querySelectorAll('.day')[index]?.textContent;
  const slot = (id: string) => page.querySelector<HTMLElement>(`[data-slot="${id}"]`);
  return { page, press, openEvent, slot, day, fixture, store };
}

describe('WeekPage', () => {
  it('should show each day with its events and due tasks', async () => {
    const { page, press, day } = await open(
      aDashboard({
        events: [anEvent({ repeat: 'weekly' })],
        tasks: [aTask({ due: localDate('2026-12-31') })],
      }),
    );
    expect(page.querySelector('h1')?.textContent).toBe('28 Dec to 3 Jan');
    expect(day(2)).toContain('09:00 to 10:00');
    expect(day(3)).toContain('Due: Buy lamps');
    await press('Next week');
    expect(page.querySelector('h1')?.textContent).toBe('4 Jan to 10 Jan');
    expect(day(2)).toContain('Swim');
    await press('Today');
    expect(page.querySelector('h1')?.textContent).toBe('28 Dec to 3 Jan');
  });

  it('should add hours when something falls outside the usual day', async () => {
    const early = await open(aDashboard({ events: [anEvent({ start: 5 * 60 + 30 })] }));
    expect(early.page.querySelector('.hours span')?.textContent).toBe('05:00');
    expect(
      early.page.querySelector<HTMLElement>('.times li')?.style.getPropertyValue('--top'),
    ).toBe('0.5');
  });

  it('should edit an event and give focus back to it', async () => {
    const { page, press, openEvent, fixture, store } = await open(
      aDashboard({ events: [anEvent()] }),
    );
    await openEvent();
    const time = page.querySelector<HTMLInputElement>('input[name=time]');
    if (!time) throw new Error('The form is missing');
    time.value = '18:45';
    time.dispatchEvent(new Event('change'));
    await press('Mark as done');
    await press('Save');
    await fixture.whenStable();
    expect(store.dashboard().events).toEqual([
      anEvent({ start: 18 * 60 + 45, doneDays: [localDate('2026-12-30')] }),
    ]);
    expect(document.activeElement).toBe(page.querySelector('[data-event]'));
  });

  it('should return to the day a repeating event was opened from', async () => {
    const { page, press, fixture } = await open(
      aDashboard({ events: [anEvent({ repeat: 'daily' })] }),
    );
    const friday = () => page.querySelector<HTMLElement>('[data-event][data-day="2027-01-01"]');
    friday()?.click();
    await fixture.whenStable();
    await press('Cancel');
    expect(document.activeElement).toBe(friday());
  });

  it('should keep focus on the page when an event is deleted', async () => {
    const { press, openEvent, slot, store } = await open(aDashboard({ events: [anEvent()] }));
    await openEvent();
    await press('Delete');
    await press('Delete it');
    expect(store.dashboard().events).toEqual([]);
    expect(document.activeElement).toBe(slot('2026-12-30 9'));
  });

  it('should add an event at the time that was chosen', async () => {
    const { page, press, slot, fixture, store } = await open(aDashboard());
    slot('2027-01-01 18')?.click();
    await fixture.whenStable();
    const title = page.querySelector<HTMLInputElement>('input[name=title]');
    if (!title) throw new Error('The form is missing');
    expect(document.activeElement).toBe(title);
    title.value = 'Film night';
    title.dispatchEvent(new Event('input'));
    await press('Save');
    await fixture.whenStable();
    expect(store.dashboard().events).toEqual([
      anEvent({
        id: expect.any(String),
        title: 'Film night',
        date: localDate('2027-01-01'),
        start: 18 * 60,
      }),
    ]);
    expect(document.activeElement).toBe(page.querySelector('[data-event]'));
  });

  it('should start at half past in the lower half of an hour', async () => {
    const { page, slot, fixture } = await open(aDashboard());
    const target = slot('2026-12-30 18');
    if (!target) throw new Error('The time is missing');
    Object.defineProperty(target, 'offsetHeight', { value: 32 });
    const click = new MouseEvent('click', { detail: 1 });
    Object.defineProperty(click, 'offsetY', { value: 20 });
    target.dispatchEvent(click);
    await fixture.whenStable();
    expect(page.querySelector<HTMLInputElement>('input[name=time]')?.value).toBe('18:30');
  });

  it('should show the day and repetition of a new event only when asked', async () => {
    const { page, press, slot, fixture } = await open(aDashboard());
    slot('2026-12-30 10')?.click();
    await fixture.whenStable();
    expect(page.querySelector('input[name=date]')).toBeNull();
    await press('More options');
    expect(document.activeElement).toBe(page.querySelector('input[name=date]'));
  });

  it('should close with Escape and give focus back to the chosen time', async () => {
    const { page, slot, fixture, store } = await open(aDashboard());
    slot('2026-12-30 10')?.click();
    await fixture.whenStable();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(page.querySelector('.editor')).toBeNull();
    expect(document.activeElement).toBe(slot('2026-12-30 10'));
    expect(store.dashboard().events).toEqual([]);
  });

  it('should have one tab stop among the empty times and move with the arrow keys', async () => {
    const { page, slot, fixture } = await open(aDashboard());
    const press = (key: string) =>
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    slot('2026-12-30 9')?.focus();
    press('ArrowRight');
    press('ArrowDown');
    expect(document.activeElement).toBe(slot('2026-12-31 10'));
    await fixture.whenStable();
    expect(page.querySelectorAll('[data-slot][tabindex="0"]')).toHaveLength(1);
  });

  it('should save a rating for the week shown', async () => {
    const { page, press, fixture, store } = await open(aDashboard());
    await press('Previous week');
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
  });
});
