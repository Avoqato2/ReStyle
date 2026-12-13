import { Component, computed, input } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonContent, IonIcon, IonItem, IonModal, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { options } from 'ionicons/icons';

import { AppChipComponent } from '../app-chip/app-chip.component';
import { GARMENT_CATEGORIES, GARMENT_COLORS, GARMENT_MATERIALS } from '../../pages/add-garment/garment.constants';

type ChipOption = { value: string; label: string };
// icon = Ionicons-Name, muss in addIcons registriert sein
type FilterSection = { title: string; icon: string; options: ChipOption[] };
export type FilterSheetType = 'garment' | 'outfit';

// Testdaten, noch ohne Filterlogik
const SEASON_SECTION: FilterSection = {
  title: 'Saison',
  icon: 'options',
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
  options: [{ value: 'favorite', label: 'Favoriten' }],
};

const GARMENT_SECTIONS: FilterSection[] = [
  { title: 'Kategorien', icon: 'options', options: GARMENT_CATEGORIES },
  { title: 'Favoriten', icon: 'options', options: [{ value: 'favorite', label: 'Nur Favoriten' }] },
  {
    title: 'Marke',
    icon: 'options',
    // Testdaten, später aus den eigenen Garments laden
    options: [
      { value: 'Zara', label: 'Zara' },
      { value: 'H&M', label: 'H&M' },
      { value: 'Nike', label: 'Nike' },
      { value: "Levi's", label: "Levi's" },
      { value: 'Mango', label: 'Mango' },
    ],
  },
  { title: 'Farbe', icon: 'options', options: GARMENT_COLORS },
  { title: 'Material', icon: 'options', options: GARMENT_MATERIALS },
  SEASON_SECTION,
];

// Kein Status-Chip gewählt = alle Outfits
const OUTFIT_SECTIONS: FilterSection[] = [
  SEASON_SECTION,
  {
    title: 'Status',
    icon: 'options',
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
  imports: [IonModal, IonContent, IonText, IonIcon, IonItem, IonAccordionGroup, IonAccordion, AppChipComponent],
  templateUrl: './filter-sheet.component.html',
  styleUrls: ['./filter-sheet.component.scss'],
})
export class FilterSheetComponent {
  // ID des Elements, das das Sheet öffnet
  trigger = input.required<string>();
  type = input<FilterSheetType>('garment');

  readonly sections = computed(() => (this.type() === 'outfit' ? OUTFIT_SECTIONS : GARMENT_SECTIONS));

  constructor() {
    addIcons({ options });
  }
}
