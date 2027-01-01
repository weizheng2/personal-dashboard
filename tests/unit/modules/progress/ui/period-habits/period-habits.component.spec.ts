import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { aDashboard, aTracker } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { ProgressPage } from '@modules/progress/ui/progress-page/progress-page.component';

async function open(dashboard = aDashboard()) {
  const { store } = await setupApplication(dashboard, undefined, [provideRouter([])]);
  const fixture = TestBed.createComponent(ProgressPage);
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find(
      (b) => (b.ariaLabel ?? b.textContent.trim()) === text,
    );
  return { page, button, fixture, store };
}

describe('PeriodHabits', () => {
  it('should move a habit with the arrow keys and by dragging', async () => {
    const trackers = ['Read', 'Stretch', 'Swim'].map((name) => aTracker({ id: name, name }));
    const { page, fixture, store } = await open(aDashboard({ trackers }));
    const order = () => store.dashboard().trackers.map(({ id }) => id);
    const grip = (id: string) => page.querySelector<HTMLElement>(`[data-habit=${id}] .grip`);
    grip('Stretch')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await fixture.whenStable();
    expect(order()).toEqual(['Stretch', 'Read', 'Swim']);
    expect(document.activeElement).toBe(grip('Stretch'));

    page.querySelectorAll('[data-habit]').forEach((row, index) => {
      row.getBoundingClientRect = () => new DOMRect(0, index * 50, 100, 49);
    });
    const send = (type: string, clientY: number, on: EventTarget = document) =>
      on.dispatchEvent(new MouseEvent(type, { clientX: 5, clientY, bubbles: true }));
    send('pointerdown', 10, grip('Stretch') ?? document);
    send('pointermove', 120);
    await fixture.whenStable();
    expect(page.querySelector('.drop-after')?.getAttribute('data-habit')).toBe('Swim');
    send('pointerup', 120);
    await fixture.whenStable();
    expect(order()).toEqual(['Read', 'Swim', 'Stretch']);
    page.remove();
  });

  it('should still reach a paused habit without a row', async () => {
    const trackers = [aTracker({ status: 'paused' })];
    const { page, button, fixture } = await open(aDashboard({ trackers }));
    expect(page.querySelector('[data-habit]')).toBeNull();
    button('Edit Stretch')?.click();
    await fixture.whenStable();
    expect(page.querySelector<HTMLInputElement>('input[name=name]')?.value).toBe('Stretch');
    button('Cancel')?.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(button('Edit Stretch'));
    page.remove();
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
      target: { kind: 'atMost', amount: 2, unit: 'cups', steps: [1] },
      status: 'focus',
    });
  });

  it('should start with one amount for a click, and add and remove others', async () => {
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 30, unit: 'min', steps: [10] },
    });
    const { page, button, fixture, store } = await open(aDashboard({ trackers: [tracker] }));
    const press = async (text: string) => {
      button(text)?.click();
      await fixture.whenStable();
    };
    const fields = () => [...page.querySelectorAll<HTMLInputElement>('[name=step]')];
    const fill = (value: string) => {
      const field = fields().at(-1);
      if (!field) throw new Error('The amount is missing');
      expect(document.activeElement).toBe(field);
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    await press('Edit Stretch');
    expect(fields()).toHaveLength(1);
    await press('Add amount');
    fill('5');
    await press('Add amount');
    fill('60');
    expect(button('Add amount')).toBeUndefined();
    await press('Remove amount 1');
    await press('Save habit');
    expect(store.dashboard().trackers[0]?.target).toMatchObject({ steps: [5, 60] });
  });

  it('should ask before deleting', async () => {
    const { button, fixture, store } = await open();
    button('Edit Stretch')?.click();
    await fixture.whenStable();
    expect(button('Delete habit')?.closest('form')).not.toBeNull();
    button('Delete habit')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers).toHaveLength(1);
    button('Delete')?.click();
    await fixture.whenStable();
    expect(store.dashboard().trackers).toHaveLength(0);
  });

  it('should never lose the keyboard focus while editing', async () => {
    const { page, button, fixture } = await open();
    const focused = () =>
      document.activeElement?.ariaLabel ?? document.activeElement?.textContent.trim();
    const press = async (text: string) => {
      button(text)?.click();
      await fixture.whenStable();
    };
    await press('Edit Stretch');
    expect(document.activeElement).toBe(page.querySelector('input[name=name]'));
    await press('Delete habit');
    expect(focused()).toBe('Keep');
    await press('Keep');
    expect(focused()).toBe('Delete habit');
    await press('Cancel');
    expect(focused()).toBe('Edit Stretch');
    await press('Add habit');
    await press('Cancel');
    expect(focused()).toBe('Add habit');
    await press('Edit Stretch');
    await press('Delete habit');
    await press('Delete');
    expect(focused()).toBe('Add habit');
  });
});
