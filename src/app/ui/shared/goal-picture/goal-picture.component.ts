import { NgTemplateOutlet } from '@angular/common';
import { Component, input } from '@angular/core';
import { GoalPicture } from '@domain/goals/goal';

/** A picture printed in grey that fills with colour from the bottom as the goal advances. */
@Component({
  selector: 'app-goal-picture',
  imports: [NgTemplateOutlet],
  templateUrl: './goal-picture.component.html',
  styleUrl: './goal-picture.component.css',
  host: { 'aria-hidden': 'true' },
})
export class GoalPictureView {
  readonly picture = input.required<GoalPicture>();
  readonly ratio = input.required<number>();
}
