import { Component, inject, input } from '@angular/core';
import { Accent, ACCENTS } from '@modules/dashboard/domain/dashboard';
import { AppearanceService } from '../../application/appearance.service';

const OPTIONS = ACCENTS.map((value) => ({
  value,
  name: value === 'ink' ? 'Black & white' : value.charAt(0).toUpperCase() + value.slice(1),
}));

@Component({
  selector: 'app-accent-picker',
  host: { role: 'radiogroup', 'aria-label': 'Colour', '[class.list]': 'isList()' },
  templateUrl: './accent-picker.component.html',
  styleUrl: './accent-picker.component.css',
})
export class AccentPicker {
  private readonly appearance = inject(AppearanceService);

  /** Of the radio buttons, as two pickers can be on a page. */
  readonly name = input.required<string>();
  readonly isList = input(false);

  protected readonly options = OPTIONS;
  protected readonly accent = this.appearance.accent;

  protected choose(accent: Accent): void {
    void this.appearance.chooseAccent(accent);
  }
}
