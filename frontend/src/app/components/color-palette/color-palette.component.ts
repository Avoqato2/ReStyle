import { Component, input, model } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmark } from 'ionicons/icons';

import type { ChipOption } from '../../filters/filter-sections';

// Helle Farben bekommen ein dunkles Häkchen, sonst wäre es nicht sichtbar
const LIGHT_COLORS = new Set(['white', 'beige', 'yellow', 'gold', 'silver']);

@Component({
  selector: 'app-color-palette',
  standalone: true,
  imports: [IonIcon],
  templateUrl: './color-palette.component.html',
  styleUrls: ['./color-palette.component.scss'],
})
export class ColorPaletteComponent {
  options = input.required<ChipOption[]>();
  selected = model<string[]>([]);

  constructor() {
    addIcons({ checkmark });
  }

  isSelected(value: string): boolean {
    return this.selected().includes(value);
  }

  isLight(value: string): boolean {
    return LIGHT_COLORS.has(value);
  }

  toggle(value: string): void {
    this.selected.update((current) =>
      current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
    );
  }
}
