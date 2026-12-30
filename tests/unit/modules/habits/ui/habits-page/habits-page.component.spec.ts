import { TestBed } from '@angular/core/testing';
import { aDashboard, aHabit, days } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { HabitsPage } from '@modules/habits/ui/habits-page/habits-page.component';

async function open(dashboard = aDashboard()) {
  const { store } = await setupApplication(dashboard);
  const fixture = TestBed.createComponent(HabitsPage);
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  return { page, button, fixture, store };
}

const day = (page: HTMLElement, date: string) =>
  page.querySelector<HTMLButtonElement>(`[data-day="${date}"]`);

describe('HabitsPage', () => {
  it('should correct a past day and update the streak', async () => {
    const habit = aHabit({ completedDays: days('2026-12-27', '2026-12-29') });
    const { page, fixture } = await open(aDashboard({ habits: [habit] }));
    expect(page.querySelector('dd')?.textContent).toBe('1 day');
    day(page, '2026-12-28')?.click();
    await fixture.whenStable();
    expect(page.querySelector('dd')?.textContent).toBe('3 days');
    expect(day(page, '2026-12-31')?.disabled).toBe(true);
  });

  it('should mark today as done with one button', async () => {
    const { page, fixture, store } = await open();
    const today = page.querySelector<HTMLButtonElement>('button.today');
    today?.click();
    await fixture.whenStable();
    expect(store.dashboard().habits[0]?.completedDays).toEqual(['2026-12-30']);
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
    const times = page.querySelector<HTMLSelectElement>('select');
    if (!name || !times) throw new Error('The form is missing');
    name.value = 'Juggle';
    name.dispatchEvent(new Event('input'));
    times.value = '3';
    times.dispatchEvent(new Event('change'));
    button('Save habit')?.click();
    await fixture.whenStable();
    expect(store.dashboard().habits[1]).toMatchObject({
      name: 'Juggle',
      schedule: { kind: 'weekly', timesPerWeek: 3 },
    });
  });

  it('should ask before deleting', async () => {
    const { button, fixture, store } = await open();
    button('Edit')?.click();
    await fixture.whenStable();
    button('Delete habit')?.click();
    await fixture.whenStable();
    expect(store.dashboard().habits).toHaveLength(1);
    button('Delete')?.click();
    await fixture.whenStable();
    expect(store.dashboard().habits).toHaveLength(0);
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
