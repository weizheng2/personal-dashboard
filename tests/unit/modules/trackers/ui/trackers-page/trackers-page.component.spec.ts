import { TestBed } from '@angular/core/testing';
import { aDashboard, aTracker, days, ticks } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TrackersPage } from '@modules/trackers/ui/trackers-page/trackers-page.component';

async function open(dashboard = aDashboard()) {
  const { store } = await setupApplication(dashboard);
  const fixture = TestBed.createComponent(TrackersPage);
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  return { page, button, fixture, store };
}

const day = (page: HTMLElement, date: string) =>
  page.querySelector<HTMLButtonElement>(`[data-day="${date}"]`);

describe('TrackersPage', () => {
  it('should correct a past day and update the streak', async () => {
    const tracker = aTracker({ entries: ticks(days('2026-12-27', '2026-12-29')) });
    const { page, fixture } = await open(aDashboard({ trackers: [tracker] }));
    expect(page.querySelector('dd')?.textContent).toBe('1 day');
    day(page, '2026-12-28')?.click();
    await fixture.whenStable();
    expect(page.querySelector('dd')?.textContent).toBe('3 days');
    expect(day(page, '2026-12-31')?.disabled).toBe(true);
  });

  it('should mark today as done with one button', async () => {
    const { page, fixture, store } = await open();
    const today = page.querySelector<HTMLButtonElement>('button.mark');
    today?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers[0]?.entries).toEqual(ticks(days('2026-12-30')));
    expect(today?.getAttribute('aria-pressed')).toBe('true');
  });

  it('should have one tab stop and move with the arrow keys, but not into the future', async () => {
    const { page, fixture } = await open();
    const press = (key: string) =>
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    day(page, '2026-12-30')?.focus();
    press('ArrowLeft');
    expect(document.activeElement).toBe(day(page, '2026-12-23'));
    press('ArrowRight');
    press('ArrowDown');
    expect(document.activeElement).toBe(day(page, '2026-12-30'));
    await fixture.whenStable();
    expect(page.querySelectorAll('[data-day][tabindex="0"]')).toHaveLength(1);
  });

  it('should add a habit from the form', async () => {
    const { page, button, fixture, store } = await open();
    button('Add habit')?.click();
    await fixture.whenStable();
    const name = page.querySelector<HTMLInputElement>('input[name=name]');
    const times = page.querySelector<HTMLSelectElement>('select[name=times]');
    if (!name || !times) throw new Error('The form is missing');
    name.value = 'Juggle';
    name.dispatchEvent(new Event('input'));
    times.value = '3';
    times.dispatchEvent(new Event('change'));
    button('Save habit')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers[1]).toMatchObject({
      name: 'Juggle',
      schedule: { kind: 'weekly', timesPerWeek: 3 },
    });
  });

  it('should log amounts for a category, on today and on a day chosen in the grid', async () => {
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 25, unit: 'min', step: 15 },
      categories: [{ id: 'maths', name: 'Maths' }],
    });
    const { page, fixture, store } = await open(aDashboard({ trackers: [tracker] }));
    const total = () => page.querySelector('app-tracker-log p')?.textContent.trim();
    expect(total()).toBe('Today: Not logged');
    page.querySelector<HTMLButtonElement>('.more')?.click();
    await fixture.whenStable();
    expect(total()).toBe('Today: 15 of 25 min');

    day(page, '2026-12-29')?.click();
    await fixture.whenStable();
    const amount = page.querySelector<HTMLInputElement>('input[type=number]');
    if (!amount) throw new Error('The amount is missing');
    amount.value = '40';
    amount.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(total()).toBe('Yesterday: 40 of 25 min');
    expect(store.dashboard().trackers[0]?.entries).toEqual([
      { date: '2026-12-29', categoryId: 'maths', amount: 40 },
      { date: '2026-12-30', categoryId: 'maths', amount: 15 },
    ]);
  });

  it('should add a limit from the form', async () => {
    const { page, button, fixture, store } = await open();
    button('Add habit')?.click();
    await fixture.whenStable();
    const fill = async (name: string, value: string) => {
      const field = page.querySelector<HTMLInputElement>(`[name=${name}]`);
      if (!field) throw new Error(`There is no ${name}`);
      field.value = value;
      field.dispatchEvent(new Event('input'));
      field.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };
    await fill('name', 'Coffee');
    await fill('kind', 'atMost');
    await fill('amount', '2');
    await fill('unit', 'cups');
    await fill('step', '1');
    await fill('status', 'focus');
    button('Save habit')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers[1]).toMatchObject({
      name: 'Coffee',
      target: { kind: 'atMost', amount: 2, unit: 'cups', step: 1 },
      status: 'focus',
    });
  });

  it('should ask before deleting', async () => {
    const { button, fixture, store } = await open();
    button('Edit')?.click();
    await fixture.whenStable();
    button('Delete habit')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers).toHaveLength(1);
    button('Delete')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers).toHaveLength(0);
  });

  it('should never lose the keyboard focus while editing', async () => {
    const { page, button, fixture } = await open();
    const focused = () => document.activeElement?.textContent.trim();
    const press = async (text: string) => {
      button(text)?.click();
      await fixture.whenStable();
    };
    await press('Edit');
    expect(document.activeElement).toBe(page.querySelector('input[name=name]'));
    await press('Delete habit');
    expect(focused()).toBe('Keep');
    await press('Keep');
    expect(focused()).toBe('Delete habit');
    await press('Cancel');
    expect(focused()).toBe('Edit');
    await press('Add habit');
    await press('Cancel');
    expect(focused()).toBe('Add habit');
    await press('Edit');
    await press('Delete habit');
    await press('Delete');
    expect(focused()).toBe('Add habit');
  });
});
