import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import {
  IonAccordion,
  IonAccordionGroup,
  IonContent,
  IonFooter,
  IonIcon,
  IonItem,
  IonModal,
  IonText,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { colorPalette, heart, leaf, options, shapes } from 'ionicons/icons';

import { AppButtonComponent } from '../app-button/app-button.component';
import { AppChipComponent } from '../app-chip/app-chip.component';
import { ColorPaletteComponent } from '../color-palette/color-palette.component';
import type { GarmentFilter } from '../../supabase/services/garment.service';
import { type FilterSection, GARMENT_SECTIONS, OUTFIT_SECTIONS } from '../../filters/filter-sections';
import { type FilterSelection, toGarmentFilter } from '../../filters/garment-filter';

export type FilterSheetType = 'garment' | 'outfit';

@Component({
  selector: 'app-filter-sheet',
  standalone: true,
  imports: [
    IonModal,
    IonContent,
    IonFooter,
    IonText,
    IonIcon,
    IonItem,
    IonAccordionGroup,
    IonAccordion,
    AppChipComponent,
    AppButtonComponent,
    ColorPaletteComponent,
  ],
  templateUrl: './filter-sheet.component.html',
  styleUrls: ['./filter-sheet.component.scss'],
})
export class FilterSheetComponent {
  // ID des Elements, das das Sheet öffnet
  trigger = input.required<string>();
  type = input<FilterSheetType>('garment');

  // Wird bei „Anwenden“ und „Zurücksetzen“ ausgelöst
  applied = output<GarmentFilter>();

  readonly sections = computed(() => (this.type() === 'outfit' ? OUTFIT_SECTIONS : GARMENT_SECTIONS));

  // draft = aktuelle Chip-Auswahl, appliedSelection = zuletzt angewendeter Stand
  readonly draft = signal<FilterSelection>({});
  private readonly appliedSelection = signal<FilterSelection>({});

  private readonly modal = viewChild.required('modal', { read: ElementRef });

  constructor() {
    addIcons({ options, leaf, heart, shapes, colorPalette });
  }

  isSelected(section: FilterSection, value: string): boolean {
    return !!section.key && (this.draft()[section.key]?.includes(value) ?? false);
  }

  selectedValues(section: FilterSection): string[] {
    return section.key ? (this.draft()[section.key] ?? []) : [];
  }

  setValues(section: FilterSection, values: string[]): void {
    const key = section.key;
    if (!key) return;

    this.draft.update((selection) => ({ ...selection, [key]: values }));
  }

  toggle(section: FilterSection, value: string): void {
    const key = section.key;
    if (!key) return;

    this.draft.update((selection) => {
      const current = selection[key] ?? [];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      return { ...selection, [key]: next };
    });
  }

  apply(): void {
    this.appliedSelection.set(this.draft());
    this.applied.emit(toGarmentFilter(this.draft()));
    void this.modal().nativeElement.dismiss();
  }

  reset(): void {
    this.draft.set({});
    this.appliedSelection.set({});
    this.applied.emit({});
  }

  // Schließen ohne „Anwenden“ verwirft die Auswahl
  discardDraft(): void {
    this.draft.set(this.appliedSelection());
  }
}
