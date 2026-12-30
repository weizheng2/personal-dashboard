import { TestBed } from '@angular/core/testing';
import { aDashboard, aGoal } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { GoalsService } from '@modules/goals/application/goals.service';

describe('GoalsService', () => {
  it('should tick a step', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(GoalsService);
    await service.toggleStep('goal-1', 'step-2');
    expect(service.goals()[0]?.steps.every((step) => step.done)).toBe(true);
  });

  it('should keep existing steps, add new ones and drop blank ones when editing', async () => {
    await setupApplication(aDashboard());
    const service = TestBed.inject(GoalsService);
    const goal = aGoal();
    await service.edit('goal-1', {
      ...goal,
      steps: [...goal.steps, { title: ' Harvest ', done: false }, { title: ' ', done: false }],
    });
    expect(service.goals()[0]?.steps).toEqual([
      ...goal.steps,
      { id: expect.any(String), title: 'Harvest', done: false },
    ]);
  });
});
