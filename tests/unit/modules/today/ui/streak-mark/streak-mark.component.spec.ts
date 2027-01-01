import { TestBed } from '@angular/core/testing';
import { StreakMark } from '@modules/today/ui/streak-mark/streak-mark.component';

async function show(current: number, unit: 'day' | 'week' = 'day') {
  const fixture = TestBed.createComponent(StreakMark);
  fixture.componentRef.setInput('streak', { current, best: current, unit });
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { element, icon: element.querySelector('path')?.getAttribute('d') };
}

describe('StreakMark', () => {
  it('should have a bigger fire the longer a streak is', async () => {
    const icons = [];
    for (const days of [1, 6, 7, 29, 30, 100]) icons.push((await show(days)).icon);
    expect(icons[0]).toBe(icons[1]);
    expect(icons[2]).toBe(icons[3]);
    expect(icons[4]).toBe(icons[5]);
    expect(new Set(icons).size).toBe(3);
  });

  it('should count a week as seven days, and say what the number is', async () => {
    const { element, icon } = await show(6, 'week');
    expect(icon).toBe((await show(42)).icon);
    expect(element.title).toBe('6 weeks in a row');
  });

  it('should show nothing without a streak', async () => {
    expect((await show(0)).element.textContent).toBe('');
  });
});
