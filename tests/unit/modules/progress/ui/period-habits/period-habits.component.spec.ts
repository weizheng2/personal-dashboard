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

  it('should leave adding and changing habits to Today', async () => {
    const { button } = await open();
    expect(button('Move Stretch, with the arrow keys')).toBeDefined();
    expect(button('Edit Stretch')).toBeUndefined();
    expect(button('Add habit')).toBeUndefined();
  });
});
