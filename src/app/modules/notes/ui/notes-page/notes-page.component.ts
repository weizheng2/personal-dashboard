import { Component, inject } from '@angular/core';
import { NotesService } from '../../application/notes.service';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';
import { injectFocus } from '@shared/ui/inject-focus';

@Component({
  selector: 'app-notes-page',
  imports: [ConfirmButton],
  templateUrl: './notes-page.component.html',
  styleUrl: './notes-page.component.css',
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
