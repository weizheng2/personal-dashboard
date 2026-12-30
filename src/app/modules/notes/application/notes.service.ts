import { computed, inject, Injectable } from '@angular/core';
import { Note } from '../domain/note';
import { DashboardStore } from '@modules/dashboard/application/dashboard.store';
import { newId } from '@shared/application/new-id';

@Injectable({ providedIn: 'root' })
export class NotesService {
  private readonly store = inject(DashboardStore);

  readonly notes = computed(() => this.store.dashboard().notes);

  /** Adds an empty note at the front and returns its id. */
  async add(): Promise<string> {
    const id = newId();
    await this.change((notes) => [{ id, title: '', text: '' }, ...notes]);
    return id;
  }

  async edit(id: string, change: Partial<Omit<Note, 'id'>>): Promise<void> {
    await this.change((notes) =>
      notes.map((note) => (note.id === id ? { ...note, ...change } : note)),
    );
  }

  async remove(id: string): Promise<void> {
    await this.change((notes) => notes.filter((note) => note.id !== id));
  }

  private change(change: (notes: readonly Note[]) => readonly Note[]): Promise<void> {
    return this.store.update((dashboard) => ({ ...dashboard, notes: change(dashboard.notes) }));
  }
}
