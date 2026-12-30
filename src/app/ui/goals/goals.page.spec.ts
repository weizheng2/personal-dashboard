import { TestBed } from '@angular/core/testing';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { GoalsPage } from './goals.page';

async function open() {
  const { store } = await setupApplication(aDashboard());
  const fixture = TestBed.createComponent(GoalsPage);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  return { page, button, fixture, store };
}

describe('GoalsPage', () => {
  it('should fill the picture as steps are ticked', async () => {
    const { page, fixture } = await open();
    const colour = page.querySelector<HTMLElement>('.colour');
    expect(colour?.style.clipPath).toContain('50%');
    page.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('.progress')?.textContent).toContain('Finished');
    expect(colour?.style.clipPath).not.toContain('50%');
  });

  it('should show only the next step until the list is opened', async () => {
    const { page, fixture } = await open();
    const steps = () => [...page.querySelectorAll('label')].map((l) => l.textContent.trim());
    expect(steps()).toEqual(['Sow seeds']);
    page.querySelector<HTMLButtonElement>('.more')?.click();
    await fixture.whenStable();
    expect(steps()).toEqual(['Buy pots', 'Sow seeds']);
    expect(page.querySelector('.more')?.getAttribute('aria-expanded')).toBe('true');
  });

  it('should add a step while editing and keep the ticked ones', async () => {
    const { page, button, fixture, store } = await open();
    button('Edit')?.click();
    await fixture.whenStable();
    button('Add step')?.click();
    await fixture.whenStable();
    const inputs = page.querySelectorAll<HTMLInputElement>('.step input');
    const last = inputs[inputs.length - 1];
    if (!last) throw new Error('The new step is missing');
    last.value = 'Harvest';
    last.dispatchEvent(new Event('input'));
    button('Save goal')?.click();
    await fixture.whenStable();
    expect(store.dashboard().goals[0]?.steps).toMatchObject([
      { id: 'step-1', done: true },
      { id: 'step-2', done: false },
      { title: 'Harvest', done: false },
    ]);
  });
});
