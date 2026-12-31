import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { aDashboard, aTracker } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { TrackersPage } from '@modules/trackers/ui/trackers-page/trackers-page.component';

async function open(dashboard = aDashboard()) {
  const { store } = await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(TrackersPage);
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  return { page, button, fixture, store };
}

describe('TrackersPage', () => {
  it('should put a habit first and keep the focus on it', async () => {
    const trackers = ['Read', 'Stretch'].map((name) => aTracker({ id: name, name }));
    const { page, fixture } = await open(aDashboard({ trackers }));
    page.querySelector<HTMLButtonElement>('[data-tracker=Stretch] .up')?.click();
    await fixture.whenStable();
    const rows = [...page.querySelectorAll('[data-tracker]')];
    expect(rows.map((row) => row.getAttribute('data-tracker'))).toEqual(['Stretch', 'Read']);
    expect(document.activeElement).toBe(page.querySelector('[data-tracker=Stretch] .down'));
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
