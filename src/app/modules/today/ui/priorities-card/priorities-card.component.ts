import { Component, computed, inject } from '@angular/core';
import { DayLogService } from '../../application/day-log.service';

@Component({
  selector: 'app-priorities-card',
  host: { class: 'card filled' },
  templateUrl: './priorities-card.component.html',
  styleUrl: './priorities-card.component.css',
})
export class PrioritiesCard {
  protected readonly service = inject(DayLogService);

  protected readonly priorities = computed(() => this.service.log().priorities);
  protected readonly done = computed(
    () => this.priorities().filter((priority) => priority.done).length,
  );
}
