import { Component, computed, inject } from '@angular/core';
import { DayLogService } from '@application/today/day-log.service';

@Component({
  selector: 'app-priorities-card',
  host: { class: 'card filled' },
  template: `
    <div class="card-title">
      <h2>Three that matter</h2>
      <p class="figure">{{ done() }}/3</p>
    </div>
    <ol>
      @for (priority of priorities(); track $index; let index = $index) {
        <li>
          <input
            #tick
            type="checkbox"
            [attr.aria-label]="'Done: ' + (priority.title || 'priority ' + (index + 1))"
            [disabled]="!priority.title.trim()"
            [checked]="priority.done"
            (change)="service.changePriority(index, { done: tick.checked })"
          />
          <input
            #title
            class="title"
            maxlength="100"
            autocomplete="off"
            placeholder="One thing"
            [class.done]="priority.done"
            [attr.aria-label]="'Priority ' + (index + 1)"
            [value]="priority.title"
            (input)="service.changePriority(index, { title: title.value })"
          />
        </li>
      }
    </ol>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
    }

    .figure {
      font-size: 2.25rem;
    }

    ol {
      display: grid;
      flex: 1;
    }

    li {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-height: 3.5rem;
    }

    li + li {
      border-top: 1px solid var(--line);
    }

    .title {
      flex: 1;
      min-width: 0;
      min-height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
      font-size: 1.25rem;
      font-weight: 500;
      text-overflow: ellipsis;
    }

    .title.done {
      text-decoration: line-through;
    }

    :disabled {
      cursor: default;
      opacity: 0.6;
    }
  `,
})
export class PrioritiesCard {
  protected readonly service = inject(DayLogService);

  protected readonly priorities = computed(() => this.service.log().priorities);
  protected readonly done = computed(
    () => this.priorities().filter((priority) => priority.done).length,
  );
}
