import { Component, computed, input } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonContent, IonIcon, IonItem, IonModal, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { options } from 'ionicons/icons';

import { AppChipComponent } from '../app-chip/app-chip.component';
import { GARMENT_LAYERS } from '../../pages/add-garment/garment.constants';

type ChipOption = { value: string; label: string };
type FilterSection = { title: string; options: ChipOption[] };
export type FilterSheetType = 'garment' | 'outfit';

// Testdaten, noch ohne Filterlogik
const SEASON_SECTION: FilterSection = {
  title: 'Saison',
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
  options: [{ value: 'favorite', label: 'Favoriten' }],
};

const GARMENT_SECTIONS: FilterSection[] = [
  { title: 'Layer', options: GARMENT_LAYERS },
  SEASON_SECTION,
  {
    title: 'Farbe',
    options: [
      { value: 'black', label: 'Schwarz' },
      { value: 'white', label: 'Weiß' },
      { value: 'blue', label: 'Blau' },
      { value: 'red', label: 'Rot' },
      { value: 'beige', label: 'Beige' },
    ],
  },
  FAVORITE_SECTION,
];

// Kein Status-Chip gewählt = alle Outfits
const OUTFIT_SECTIONS: FilterSection[] = [
  SEASON_SECTION,
  {
    title: 'Status',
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
