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
import { options } from 'ionicons/icons';

import { AppButtonComponent } from '../app-button/app-button.component';
import { AppChipComponent } from '../app-chip/app-chip.component';
import type { GarmentFilter } from '../../supabase/services/garment.service';
import { type FilterKey, type FilterSelection, toGarmentFilter } from './garment-filter';
import { GARMENT_CATEGORIES, GARMENT_COLORS, GARMENT_MATERIALS } from '../../pages/add-garment/garment.constants';

type ChipOption = { value: string; label: string };
// icon = Ionicons-Name, muss in addIcons registriert sein.
// Ohne key: Platzhalter, Chips deaktiviert und ohne Filterwirkung.
export type FilterSection = { title: string; icon: string; key?: FilterKey; options: ChipOption[] };
export type FilterSheetType = 'garment' | 'outfit';

// Testdaten, noch ohne Filterlogik
const SEASON_SECTION: FilterSection = {
  title: 'Saison',
  icon: 'options',
  key: 'seasons',
  options: [
    { value: 'spring', label: 'Frühling' },
    { value: 'summer', label: 'Sommer' },
    { value: 'autumn', label: 'Herbst' },
    { value: 'winter', label: 'Winter' },
    { value: 'transitional_season', label: 'Übergang' },
  ],
};

const FAVORITE_SECTION: FilterSection = {
  title: 'Sonstiges',
  icon: 'options',
  key: 'favorite',
  options: [{ value: 'favorite', label: 'Favoriten' }],
};

const GARMENT_SECTIONS: FilterSection[] = [
  { title: 'Kategorien', icon: 'options', key: 'categories', options: GARMENT_CATEGORIES },
  { title: 'Favoriten', icon: 'options', key: 'favorite', options: [{ value: 'favorite', label: 'Nur Favoriten' }] },
  {
    title: 'Marke',
    icon: 'options',
    // Platzhalter mit Testdaten, später aus den eigenen Garments laden
    options: [
      { value: 'Zara', label: 'Zara' },
      { value: 'H&M', label: 'H&M' },
      { value: 'Nike', label: 'Nike' },
      { value: "Levi's", label: "Levi's" },
      { value: 'Mango', label: 'Mango' },
    ],
  },
  { title: 'Farbe', icon: 'options', key: 'colors', options: GARMENT_COLORS },
  // Platzhalter, noch ohne Filterlogik
  { title: 'Material', icon: 'options', options: GARMENT_MATERIALS },
  SEASON_SECTION,
];

// Kein Status-Chip gewählt = alle Outfits
const OUTFIT_SECTIONS: FilterSection[] = [
  SEASON_SECTION,
  {
    title: 'Status',
    icon: 'options',
    key: 'status',
    options: [
      { value: 'complete', label: 'Vollständig' },
      { value: 'incomplete', label: 'Unvollständig' },
    ],
  },
  FAVORITE_SECTION,
];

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
    addIcons({ options });
  }

  isSelected(section: FilterSection, value: string): boolean {
    return !!section.key && (this.draft()[section.key]?.includes(value) ?? false);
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
