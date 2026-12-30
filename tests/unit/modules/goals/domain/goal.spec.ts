import { aGoal } from '@tests/support/builders';
import { goalProgress, nextStep, toggleStep } from '@modules/goals/domain/goal';

describe('Goal', () => {
  it('should measure progress by completed steps', () => {
    expect(goalProgress(aGoal())).toEqual({ done: 1, total: 2, ratio: 0.5 });
    expect(goalProgress(aGoal({ steps: [] })).ratio).toBe(0);
  });

  it('should offer the first unfinished step until the goal is complete', () => {
    const goal = aGoal();
    expect(nextStep(goal)?.id).toBe('step-2');
    expect(nextStep(toggleStep(goal, 'step-2'))).toBeUndefined();
  });
});
