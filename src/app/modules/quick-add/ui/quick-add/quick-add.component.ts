import { Component, computed, inject, input, signal } from '@angular/core';
import { Added, QuickAddService } from '../../application/quick-add.service';
import { TodayService } from '@modules/today/application/today.service';
import { QuickAddItem, QuickAddTarget } from '../../domain/quick-add';
import { countOf, formatNearDay, formatTime } from '@shared/ui/format';
import { injectFocus } from '@shared/ui/inject-focus';

/** One box for plain words: it reads the day, the time and the project out of them. */
@Component({
  selector: 'app-quick-add',
  templateUrl: './quick-add.component.html',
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
  protected readonly addedText = computed(() => this.describe(this.added()?.items ?? []));
  protected readonly placeholder = computed(() =>
    this.multiline() ? this.examples().join('\n') : (this.examples()[0] ?? ''),
  );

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

  private describe(items: readonly QuickAddItem[]): string {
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
