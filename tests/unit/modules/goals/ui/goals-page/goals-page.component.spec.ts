import { TestBed } from '@angular/core/testing';
import { aDashboard, aGoal, aTracker } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import { setupApplication } from '@tests/support/setup-application';
import { stepsOf } from '@modules/goals/domain/goal';
import { UnsavedChanges } from '@shared/ui/unsaved/unsaved-changes';
import { GoalsPage } from '@modules/goals/ui/goals-page/goals-page.component';

async function open(dashboard = aDashboard()) {
  const { store } = await setupApplication(dashboard);
  const fixture = TestBed.createComponent(GoalsPage);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  return { page, button, fixture, store };
}

describe('GoalsPage', () => {
  it('should fill the bar as steps are ticked, and be one row when finished', async () => {
    const { page, fixture } = await open();
    const done = () =>
      page.querySelector<HTMLElement>('.track > span')?.style.getPropertyValue('--done');
    expect(done()).toBe('50%');
    page.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('.finished .result')?.textContent.trim()).toBe('Done All 2 steps');
    expect(page.querySelector('.track')).toBeNull();
  });

  it('should ask before another form takes the place of one with something written', async () => {
    const { page, button, fixture } = await open();
    button('Edit')?.click();
    await fixture.whenStable();
    page.querySelector('form input')?.dispatchEvent(new Event('input', { bubbles: true }));
    const unsaved = TestBed.inject(UnsavedChanges);
    button('Add goal')?.click();
    expect(unsaved.isAsking()).toBe(true);
    unsaved.reply(false);
    await fixture.whenStable();
    expect(button('Add goal')).toBeDefined();
    button('Add goal')?.click();
    unsaved.reply(true);
    await vi.waitFor(() => expect(button('Add goal')).toBeUndefined());
  });

  it('should count down to the date until the goal is finished', async () => {
    const goal = aGoal({ due: localDate('2027-01-09') });
    const { page, fixture } = await open(aDashboard({ goals: [goal] }));
    expect(page.querySelector('.figures')?.textContent).toContain('10 days left, 9 Jan 2027');
    page.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    await fixture.whenStable();
    expect(page.querySelector('article')?.textContent).not.toContain('left');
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

  it('should ask why again after each answer, and show them beside each other', async () => {
    const { page, button, fixture } = await open();
    button('Edit')?.click();
    await fixture.whenStable();
    const fields = () => [...page.querySelectorAll<HTMLInputElement>('[name=why]')];
    for (let index = 0; index < 5; index++) {
      expect(fields()).toHaveLength(index + 1);
      const field = fields()[index];
      if (!field) throw new Error('The next why is missing');
      field.value = `Answer ${index + 1}`;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    }
    expect(fields()).toHaveLength(5);
    button('Save goal')?.click();
    await fixture.whenStable();
    const whys = [...page.querySelectorAll('.whys li')].map((why) => why.textContent.trim());
    expect(whys).toHaveLength(5);
    expect(whys[0]).toMatch(/^Why\?\s*Answer 1$/);
    expect(whys[4]).toMatch(/^Principle\s*Answer 5$/);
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
    expect(store.dashboard().goals.flatMap(stepsOf)).toMatchObject([
      { id: 'step-1', done: true },
      { id: 'step-2', done: false },
      { title: 'Harvest', done: false },
    ]);
  });

  it('should tie a goal to a habit and say how far it is', async () => {
    const tracker = aTracker({
      target: { kind: 'atLeast', amount: 20, unit: 'min', steps: [5] },
      entries: [{ date: localDate('2026-12-30'), amount: 90 }],
    });
    const { page, button, fixture, store } = await open(
      aDashboard({ trackers: [tracker], goals: [] }),
    );
    const fill = async (selector: string, value: string, type: string) => {
      const field = page.querySelector<HTMLInputElement>(selector);
      if (!field) throw new Error(`There is no ${selector}`);
      field.value = value;
      field.dispatchEvent(new Event(type));
      await fixture.whenStable();
    };
    button('Add goal')?.click();
    await fixture.whenStable();
    await fill('[name=title]', 'Practise', 'input');
    await fill('[name=kind]', 'habits', 'change');
    page.querySelector<HTMLInputElement>('[name=habit]')?.click();
    await fixture.whenStable();
    await fill('[name=amount]', '180', 'input');
    button('Save goal')?.click();
    await fixture.whenStable();
    expect(store.dashboard().goals[0]?.measure).toEqual({
      kind: 'habits',
      trackerIds: ['tracker-1'],
      amount: 180,
      from: '2026-12-30',
    });
    expect(page.querySelector('.figure')?.textContent).toBe('50%');
    expect(page.querySelector('.progress')?.textContent).toBe('1 h 30 min of 3 h');
  });

  it('should tick a goal that is done once, and take it back', async () => {
    const goal = aGoal({ measure: { kind: 'once', done: false } });
    const { page, fixture, store } = await open(aDashboard({ goals: [goal] }));
    const box = page.querySelector<HTMLButtonElement>('.tick');
    box?.click();
    await fixture.whenStable();
    expect(store.dashboard().goals[0]?.measure).toEqual({ kind: 'once', done: true });
    expect(page.querySelector('.undo')).toBeNull();
    box?.click();
    await fixture.whenStable();
    expect(store.dashboard().goals[0]?.measure).toEqual({ kind: 'once', done: false });
  });
});
