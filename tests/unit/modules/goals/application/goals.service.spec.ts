import { TestBed } from '@angular/core/testing';
import { aDashboard, aGoal } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { stepsOf } from '@modules/goals/domain/goal';
import { GoalsService } from '@modules/goals/application/goals.service';

describe('GoalsService', () => {
  it('should tick a step', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(GoalsService);
    await service.toggleStep('goal-1', 'step-2');
    expect(service.progress().get('goal-1')?.ratio === 1).toBe(true);
  });

  it('should keep the chosen goal in focus until it is finished', async () => {
    const goals = [aGoal(), aGoal({ id: 'goal-2', measure: { kind: 'once', done: false } })];
    await setupApplication(aDashboard({ goals }));
    const service = TestBed.inject(GoalsService);
    expect(service.inFocus()?.id).toBe('goal-1');
    await service.putInFocus('goal-2');
    expect(service.inFocus()?.id).toBe('goal-2');
    await service.toggleStep('goal-2', 'goal-2');
    expect(service.inFocus()?.id).toBe('goal-1');
    await service.remove('goal-1');
    expect(service.inFocus()).toBeNull();
  });

  it('should keep existing steps, add new ones and drop blank ones when editing', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(GoalsService);
    const goal = aGoal();
    await service.edit('goal-1', {
      ...goal,
      whys: [' They taste good ', ' ', 'Cooking is time together'],
      measure: {
        kind: 'steps',
        steps: [...stepsOf(goal), { title: ' Harvest ', done: false }, { title: ' ', done: false }],
      },
    });
    expect(service.goals()[0]?.whys).toEqual(['They taste good', 'Cooking is time together']);
    expect(service.goals().flatMap(stepsOf)).toEqual([
      ...stepsOf(goal),
      { id: expect.any(String), title: 'Harvest', done: false },
    ]);
  });
});
