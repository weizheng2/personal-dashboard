import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Dashboard } from '@modules/dashboard/domain/dashboard';
import { localDate } from '@shared/domain/local-date';
import { aDashboard, anEvent } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { CalendarPage } from '@modules/calendar/ui/calendar-page/calendar-page.component';

async function open(dashboard: Dashboard) {
  const { store } = await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(CalendarPage);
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
  /** Lays out the days as columns of 100 by 576 pixels, so an hour is 32 pixels. */
  const drag = async (target: Element | null | undefined, from: number[], to: number[]) => {
    page.querySelectorAll('.slots').forEach((column, index) => {
      column.getBoundingClientRect = () => new DOMRect(index * 100, 0, 100, 576);
    });
    const send = (type: string, [clientX, clientY]: number[], on: EventTarget = document) =>
      on.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }));
    if (!target) throw new Error('There is nothing to drag');
    send('pointerdown', from, target);
    send('pointermove', to);
    await fixture.whenStable();
    send('pointerup', to);
    // As a browser does, on what the press and the release have in common.
    send('click', to, page.querySelector('.times') ?? page);
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const fill = async (name: string, value: string, type = 'change') => {
    const field = page.querySelector<HTMLInputElement>(`[name=${name}]`);
    if (!field) throw new Error(`There is no ${name}`);
    field.value = value;
    field.dispatchEvent(new Event(type));
    await fixture.whenStable();
  };
  const value = (name: string) => page.querySelector<HTMLInputElement>(`[name=${name}]`)?.value;
  return { page, press, openEvent, slot, day, drag, fill, value, fixture, store };
}

describe('CalendarPage', () => {
  it('should show each day with its events', async () => {
    const { page, press, day } = await open(
      aDashboard({
        events: [anEvent({ repeat: 'weekly' })],
      }),
    );
    expect(page.querySelector('h1')?.textContent.trim()).toBe('28 Dec to 3 Jan 2027');
    expect(day(2)).toContain('09:00 to 10:00');
    await press('Next week');
    expect(page.querySelector('h1')?.textContent.trim()).toBe('4 Jan to 10 Jan 2027');
    expect(day(2)).toContain('Swim');
    await press('Today');
    expect(page.querySelector('h1')?.textContent.trim()).toBe('28 Dec to 3 Jan 2027');
  });

  it('should show 6:00 to midnight, and earlier events above', async () => {
    const { page, drag, store } = await open(
      aDashboard({ events: [anEvent({ start: 5 * 60 }), anEvent({ id: 'late', start: 6 * 60 })] }),
    );
    const hours = [...page.querySelectorAll('.hours span')].map((hour) => hour.textContent);
    expect([hours[0], hours.at(-1), hours.length]).toEqual(['06:00', '00:00', 19]);
    expect(page.querySelector('.loose .event')?.textContent).toContain('05:00');
    expect(page.querySelector<HTMLElement>('.times li')?.style.getPropertyValue('--top')).toBe('0');
    await drag(page.querySelector('.loose .event'), [250, -10], [350, -10]);
    expect(store.dashboard().events[0]).toMatchObject({ date: '2026-12-31', start: 5 * 60 });
  });

  it('should edit an event and give focus back to it', async () => {
    const { page, press, openEvent, fill, value, fixture, store } = await open(
      aDashboard({ events: [anEvent()] }),
    );
    await openEvent();
    await fill('start', String(18 * 60 + 45));
    expect(value('end')).toBe(String(19 * 60 + 45));
    await press('Save');
    await fixture.whenStable();
    expect(store.dashboard().events).toEqual([anEvent({ start: 18 * 60 + 45 })]);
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
    const { page, press, openEvent, slot, store } = await open(aDashboard({ events: [anEvent()] }));
    await openEvent();
    await press('Delete');
    expect(page.querySelector('[type=submit]')).toBeNull();
    await press('Delete it');
    expect(store.dashboard().events).toEqual([]);
    expect(document.activeElement).toBe(slot('2026-12-30 9'));
  });

  it('should delete one day of a repeating event, the later ones or all', async () => {
    const { page, press, fixture } = await open(
      aDashboard({ events: [anEvent({ repeat: 'daily' })] }),
    );
    const shown = () =>
      [...page.querySelectorAll<HTMLElement>('[data-event]')].map((event) => event.dataset['day']);
    const remove = async (day: string, answer: string) => {
      page.querySelector<HTMLElement>(`[data-event][data-day="${day}"]`)?.click();
      await fixture.whenStable();
      await press('Delete');
      expect(document.activeElement?.textContent.trim()).toBe('Keep');
      await press(answer);
    };
    await remove('2026-12-31', 'This');
    expect(shown()).toEqual(['2026-12-30', '2027-01-01', '2027-01-02', '2027-01-03']);
    await remove('2027-01-02', 'This and later');
    expect(shown()).toEqual(['2026-12-30', '2027-01-01']);
    await remove('2027-01-01', 'All');
    expect(shown()).toEqual([]);
  });

  it('should ask which days to change, but not when nothing changed', async () => {
    const { page, press, openEvent, fill, value, store } = await open(
      aDashboard({ events: [anEvent({ repeat: 'weekly' })] }),
    );
    await openEvent();
    await press('Save');
    expect(page.querySelector('.editor')).toBeNull();
    await openEvent();
    await fill('start', '600');
    await press('Save');
    page.querySelector<HTMLElement>('.keep')?.click();
    await new Promise((resolve) => setTimeout(resolve));
    expect(value('start')).toBe('600');
    await press('Save');
    await press('This');
    expect(store.dashboard().events).toMatchObject([
      { start: 540, skippedDays: ['2026-12-30'] },
      { start: 600, date: '2026-12-30', repeat: 'never' },
    ]);
  });

  it('should ask after dragging a weekly event, and put it back when cancelled', async () => {
    const events = [anEvent({ repeat: 'weekly' })];
    const { page, press, drag, fixture, store } = await open(aDashboard({ events }));
    const day = () => page.querySelector<HTMLElement>('[data-event]')?.dataset['day'];
    await drag(page.querySelector('[data-event]'), [250, 70], [450, 102]);
    expect(day()).toBe('2027-01-01');
    expect(store.dashboard().events).toEqual(events);
    page.querySelector<HTMLElement>('.keep')?.click();
    await fixture.whenStable();
    expect(day()).toBe('2026-12-30');
    await drag(page.querySelector('[data-event]'), [250, 70], [450, 102]);
    await press('All');
    expect(store.dashboard().events).toEqual([
      anEvent({ repeat: 'weekly', date: localDate('2027-01-01'), start: 600 }),
    ]);
  });

  it('should move one day of a daily event to another day without asking', async () => {
    const { page, drag, store } = await open(
      aDashboard({ events: [anEvent({ repeat: 'daily' })] }),
    );
    await drag(page.querySelector('[data-event]'), [250, 70], [350, 102]);
    expect(page.querySelector('.editor')).toBeNull();
    expect(store.dashboard().events).toMatchObject([
      { repeat: 'daily', skippedDays: ['2026-12-30'] },
      { repeat: 'never', date: '2026-12-31', start: 600 },
    ]);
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
    expect(page.querySelector<HTMLSelectElement>('[name=start]')?.value).toBe(String(18 * 60 + 30));
  });

  it('should set the day, both times and the repetition of a new event', async () => {
    const { page, press, slot, fill, value, fixture, store } = await open(aDashboard());
    slot('2026-12-30 10')?.click();
    await fixture.whenStable();
    expect([value('date'), value('start'), value('end')]).toEqual(['2026-12-30', '600', '660']);
    await fill('title', 'Choir', 'input');
    await fill('end', '1440');
    await fill('date', '2026-12-31');
    await fill('repeat', 'weekly');
    expect(page.querySelector('.draft')?.textContent).toContain('Choir');
    await press('Save');
    expect(store.dashboard().events).toMatchObject([
      { title: 'Choir', date: '2026-12-31', start: 600, minutes: 840, repeat: 'weekly' },
    ]);
  });

  it('should offer ends by the quarter for an hour, then by the half hour', async () => {
    const { page, openEvent } = await open(aDashboard({ events: [anEvent({ minutes: 80 })] }));
    await openEvent();
    const ends = [...page.querySelectorAll('[name=end] option')].map((o) => o.textContent.trim());
    expect(ends.slice(0, 8)).toEqual([
      '09:15 (15 min)',
      '09:30 (30 min)',
      '09:45 (45 min)',
      '10:00 (1 h)',
      '10:20 (1:20)',
      '10:30 (1.5 h)',
      '11:00 (2 h)',
      '11:30 (2.5 h)',
    ]);
    expect(ends.at(-1)).toBe('00:00 (15 h)');
  });

  it('should fill the day of an all-day event and move it to another day', async () => {
    const { page, drag, value, fixture, store } = await open(
      aDashboard({ events: [anEvent({ start: null })] }),
    );
    const covered = () => [...page.querySelectorAll('.day')].map((d) => d.matches('.covered'));
    expect(covered().indexOf(true)).toBe(2);
    await drag(page.querySelector('[data-event]'), [250, -10], [450, 60]);
    expect(store.dashboard().events).toEqual([
      anEvent({ start: null, date: localDate('2027-01-01') }),
    ]);
    expect(covered().indexOf(true)).toBe(4);
    await drag(page.querySelector('.fill'), [450, 300], [350, 300]);
    expect(covered().indexOf(true)).toBe(3);
    page.querySelector<HTMLElement>('.fill')?.click();
    await fixture.whenStable();
    expect(value('title')).toBe(anEvent().title);
  });

  it('should keep the times while an event lasts all day', async () => {
    const { page, openEvent, value, fixture } = await open(aDashboard({ events: [anEvent()] }));
    await openEvent();
    const allDay = page.querySelector<HTMLInputElement>('[name=all-day]');
    allDay?.click();
    await fixture.whenStable();
    expect(value('start')).toBeUndefined();
    allDay?.click();
    await fixture.whenStable();
    expect([value('start'), value('end')]).toEqual(['540', '600']);
  });

  it('should add an event by dragging, and drag it again before saving', async () => {
    const { page, press, slot, drag, fill, value, store } = await open(aDashboard());
    await drag(slot('2026-12-30 10'), [250, 128], [250, 176]);
    expect([value('start'), value('end')]).toEqual(['600', '690']);
    await fill('title', 'Film', 'input');
    await drag(page.querySelector('.draft .event'), [250, 100], [350, 132]);
    expect([value('title'), value('date')]).toEqual(['Film', '2026-12-31']);
    await press('Save');
    expect(store.dashboard().events).toMatchObject([
      { title: 'Film', date: '2026-12-31', start: 660, minutes: 90 },
    ]);
  });

  it('should move an event by dragging it, and change its end by the lower edge', async () => {
    const { page, drag, store } = await open(aDashboard({ events: [anEvent()] }));
    await drag(page.querySelector('[data-event]'), [250, 70], [450, 102]);
    expect(store.dashboard().events).toEqual([
      anEvent({ date: localDate('2027-01-01'), start: 600 }),
    ]);
    expect(document.activeElement).toBe(page.querySelector('[data-event]'));
    await drag(page.querySelector('[data-event] .edge'), [450, 127], [450, 143]);
    expect(store.dashboard().events).toMatchObject([{ start: 600, minutes: 90 }]);
    expect(page.querySelector('.editor')).toBeNull();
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

  it('should close when something outside is clicked, and open another event', async () => {
    const { page, openEvent, slot, fixture } = await open(aDashboard({ events: [anEvent()] }));
    const click = async (id: string) => {
      slot(id)?.click();
      await fixture.whenStable();
    };
    await click('2026-12-30 14');
    page.querySelector<HTMLElement>('.editor [name=title]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('.editor')).not.toBeNull();
    await click('2026-12-31 14');
    expect(page.querySelector('.editor')).toBeNull();
    await click('2026-12-31 14');
    await openEvent();
    expect(page.querySelector<HTMLInputElement>('[name=title]')?.value).toBe(anEvent().title);
    page.querySelector('h1')?.click();
    await fixture.whenStable();
    expect(page.querySelector('.editor')).toBeNull();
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

  it('should show the month and the year, and open the day or month chosen', async () => {
    const { page, fixture } = await open(aDashboard({ events: [anEvent({ repeat: 'weekly' })] }));
    fixture.componentRef.setInput('kind', 'month');
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('December');
    expect(page.querySelectorAll('app-calendar-month button')).toHaveLength(35);
    expect(page.querySelector('app-calendar-month .event')?.textContent).toContain(anEvent().title);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    page.querySelector<HTMLButtonElement>('[data-day="2026-12-09"]')?.click();
    expect(navigate).toHaveBeenLastCalledWith(['/calendar', 'week']);
    fixture.componentRef.setInput('kind', 'week');
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toContain('7 Dec to 13 Dec');

    fixture.componentRef.setInput('kind', 'year');
    await fixture.whenStable();
    expect(page.querySelectorAll('[data-month]')).toHaveLength(12);
    page.querySelector<HTMLButtonElement>('[data-month="2026-03-01"]')?.click();
    expect(navigate).toHaveBeenLastCalledWith(['/calendar', 'month']);
  });
});
