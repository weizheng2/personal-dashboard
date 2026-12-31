import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Switches between the pages that look back. */
@Component({
  selector: 'app-progress-tabs',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './progress-tabs.component.html',
  styleUrl: './progress-tabs.component.css',
})
export class ProgressTabs {
  protected readonly links = [
    { path: '/progress/month', label: 'Month' },
    { path: '/progress/year', label: 'Year' },
  ];
}
