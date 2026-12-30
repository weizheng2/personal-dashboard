import { TestBed } from '@angular/core/testing';
import { Dashboard } from '@domain/dashboard/dashboard';
import { localDate } from '@domain/dates/local-date';
import { aDashboard, anEvent, aTask } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { WeekPage } from './week.page';

async function open(dashboard: Dashboard) {
  const { store } = await setupApplication(dashboard);
  const fixture = TestBed.createComponent(WeekPage);
  const page = fixture.nativeElement as HTMLElement;
  document.body.append(page);
  await fixture.whenStable();
  const press = async (text: string) => {
    [...page.querySelectorAll('button')]
      .find((b) => b.textContent.trim().startsWith(text))
      ?.click();
    await fixture.whenStable();
  };
  const openEvent = async () => {
    page.querySelector<HTMLButtonElement>('[data-event]')?.click();
    await fixture.whenStable();
  };
  const day = (index: number) => page.querySelectorAll('.day')[index]?.textContent;
  return { page, press, openEvent, day, fixture, store };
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
    await press('Next');
    expect(page.querySelector('h1')?.textContent).toBe('4 Jan to 10 Jan');
    expect(day(2)).toContain('Swim');
    await press('This week');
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
    await press('Save event');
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
    const { page, press, openEvent, store } = await open(aDashboard({ events: [anEvent()] }));
    await openEvent();
    await press('Delete event');
    await press('Delete');
    expect(store.dashboard().events).toEqual([]);
    expect(document.activeElement).toBe(page.querySelector('.previous'));
  });

  it('should save the focus and a rating for the week shown', async () => {
    const { page, press, fixture, store } = await open(aDashboard());
    await press('Previous');
    const focus = page.querySelector<HTMLInputElement>('.intro input');
    const rating = page.querySelector<HTMLInputElement>('input[type=range]');
    if (!focus || !rating) throw new Error('The fields are missing');
    focus.value = 'Rest';
    focus.dispatchEvent(new Event('input'));
    rating.value = '7';
    rating.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(store.dashboard().weeks).toMatchObject([
      { monday: '2026-12-21', focus: 'Rest', balance: { health: 7 } },
    ]);
    expect(page.querySelector('.review')?.textContent).toContain('7.0 average');
  });
});
