import { Component, inject, input, signal } from '@angular/core';
import { Added, QuickAddService } from '@application/quick-add/quick-add.service';
import { TodayService } from '@application/today/today.service';
import { QuickAddItem, QuickAddTarget } from '@domain/quick-add/quick-add';
import { countOf, formatNearDay, formatTime } from '../format';
import { injectFocus } from '../inject-focus';

/** One box for plain words: it reads the day, the time and the project out of them. */
@Component({
  selector: 'app-quick-add',
  template: `
    <form (submit)="submit($event)">
      @if (multiline()) {
        <textarea
          class="input box"
          rows="3"
          maxlength="1000"
          [attr.aria-label]="label()"
          [placeholder]="examples().join('\\n')"
          [value]="text()"
          (input)="write($event)"
          (keydown.control.enter)="submit($event)"
          (keydown.meta.enter)="submit($event)"
        ></textarea>
      } @else {
        <input
          class="input box"
          maxlength="200"
          autocomplete="off"
          [attr.aria-label]="label()"
          [placeholder]="examples()[0] ?? ''"
          [value]="text()"
          (input)="write($event)"
        />
      }
      <button type="submit" class="button primary">Add</button>
    </form>
    <p class="small" role="status">
      @if (added(); as added) {
        <span>{{ describe(added.items) }}</span>
        <button type="button" class="link" (click)="undo(added)">Undo</button>
      }
    </p>
    @if (!added()) {
      <div class="examples">
        <span class="small muted">Try</span>
        @for (example of examples(); track example) {
          <button type="button" class="small" (click)="use(example)">{{ example }}</button>
        }
      </div>
    }
  `,
  styleUrl: './quick-add.component.css',
})
export class QuickAdd {
  private readonly service = inject(QuickAddService);
  private readonly today = inject(TodayService).today;
  private readonly focus = injectFocus();

  readonly label = input.required<string>();
  readonly examples = input.required<readonly string[]>();
  readonly target = input<QuickAddTarget>('auto');
  readonly multiline = input(false);

  protected readonly text = signal('');
  protected readonly added = signal<Added | null>(null);

  protected write(event: Event): void {
    this.text.set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  protected use(example: string): void {
    this.text.set(example);
    this.focus('.box');
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    const added = await this.service.add(this.text(), this.target());
    if (!added) return;
    this.added.set(added);
    this.text.set('');
    this.focus('.box');
  }

  protected async undo(added: Added): Promise<void> {
    await added.undo();
    this.added.set(null);
    this.focus('.box');
  }

  protected describe(items: readonly QuickAddItem[]): string {
    const [item] = items;
    if (item === undefined) return '';
    if (items.length > 1) return `${countOf(items.length, 'thing')} added.`;
    const { title } = item.draft;
    if (item.kind === 'task') {
      const { due, project } = item.draft;
      const details = [due && `due ${this.day(due)}`, project && `in ${project}`].filter(Boolean);
      return `Task added: ${[title, ...details].join(', ')}.`;
    }
    const { date, start, repeat } = item.draft;
    const time = start === null ? '' : ` at ${formatTime(start)}`;
    const every = { never: '', daily: ', every day', weekly: ', every week' }[repeat];
    return `Event added: ${title}, ${this.day(date)}${time}${every}.`;
  }

  private day(day: Parameters<typeof formatNearDay>[0]): string {
    const text = formatNearDay(day, this.today());
    return /^(Today|Tomorrow)$/.test(text) ? text.toLowerCase() : text;
  }
}
