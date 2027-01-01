import { aGoal, aTracker, days } from '@tests/support/builders';
import { localDate } from '@shared/domain/local-date';
import { goalProgress, nextStep, toggleStep } from '@modules/goals/domain/goal';

describe('Goal', () => {
  it('should measure progress by completed steps', () => {
    expect(goalProgress(aGoal(), [])).toEqual({ done: 1, total: 2, ratio: 0.5 });
    expect(goalProgress(aGoal({ measure: { kind: 'steps', steps: [] } }), []).ratio).toBe(0);
  });

  it('should offer the first unfinished step until the goal is complete', () => {
    const goal = aGoal();
    expect(nextStep(goal)?.id).toBe('step-2');
    expect(nextStep(toggleStep(goal, 'step-2'))).toBeUndefined();
  });

  it('should be its own step when it is done once', () => {
    const goal = aGoal({ measure: { kind: 'once', done: false } });
    expect(nextStep(goal)?.title).toBe(goal.title);
    expect(goalProgress(toggleStep(goal, goal.id), []).ratio).toBe(1);
  });

  it('should add up habits in the same unit from the first day', () => {
    const run = (id: string, unit: string) =>
      aTracker({
        id,
        target: { kind: 'atLeast', amount: 5, unit, steps: [1] },
        entries: days('2026-12-01', '2026-12-10', '2026-12-11').map((date) => ({
          date,
          categoryId: null,
          amount: date === '2026-12-11' ? 2 : 6,
        })),
      });
    const goal = aGoal({
      measure: {
        kind: 'habits',
        trackerIds: ['a', 'b'],
        amount: 32,
        from: localDate('2026-12-10'),
      },
    });
    expect(goalProgress(goal, [run('a', 'km'), run('b', 'km')])).toEqual({
      done: 16,
      total: 32,
      ratio: 0.5,
    });
    // Without a unit in common, the days that reached the minimum count.
    expect(goalProgress(goal, [run('a', 'km'), run('b', 'min')]).done).toBe(2);
    expect(goalProgress(goal, []).ratio).toBe(0);
  });
});
