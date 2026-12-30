import { Component, inject } from '@angular/core';
import { NotesService } from '@application/notes/notes.service';
import { ConfirmButton } from '@ui/shared/confirm-button/confirm-button.component';
import { injectFocus } from '@ui/shared/inject-focus';

@Component({
  selector: 'app-notes-page',
  imports: [ConfirmButton],
  template: `
    <div class="page">
      <header class="page-header">
        <h1>Notes</h1>
        <button type="button" class="button primary add" (click)="add()">New note</button>
      </header>
      <ul>
        @for (note of service.notes(); track note.id) {
          <li class="card" [attr.data-note]="note.id">
            <input
              #title
              maxlength="100"
              autocomplete="off"
              placeholder="Title"
              aria-label="Title"
              [value]="note.title"
              (input)="service.edit(note.id, { title: title.value })"
            />
            <textarea
              #text
              rows="6"
              placeholder="Write anything"
              [attr.aria-label]="note.title || 'Note'"
              [value]="note.text"
              (input)="service.edit(note.id, { text: text.value })"
            ></textarea>
            <app-confirm-button
              label="Delete"
              question="Delete this note?"
              confirmLabel="Delete note"
              (confirmed)="remove(note.id)"
            />
          </li>
        } @empty {
          <li class="card">No notes yet. They save as you type.</li>
        }
      </ul>
    </div>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
      align-items: start;
      gap: var(--space-4);
    }

    input,
    textarea {
      display: block;
      width: 100%;
      padding: 0;
      border: 0;
      background: none;
    }

    input {
      min-height: 2.75rem;
      font-size: 1.375rem;
      font-weight: 600;
    }

    textarea {
      field-sizing: content;
      min-height: 9rem;
      margin-bottom: var(--space-3);
      resize: vertical;
    }
  `,
})
export class NotesPage {
  protected readonly service = inject(NotesService);
  private readonly focus = injectFocus();

  protected async add(): Promise<void> {
    const id = await this.service.add();
    this.focus(`[data-note=${JSON.stringify(id)}] input`);
  }

  protected remove(id: string): void {
    void this.service.remove(id);
    this.focus('.add');
  }
}
