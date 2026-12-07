import { Component, input } from '@angular/core';
import { IonContent, IonModal, IonText } from '@ionic/angular';

import { AppChipComponent } from '../app-chip/app-chip.component';
import { GARMENT_LAYERS } from '../../pages/add-garment/garment.constants';

type ChipOption = { value: string; label: string };
type FilterSection = { title: string; options: ChipOption[] };

@Component({
  selector: 'app-filter-sheet',
  standalone: true,
  imports: [IonModal, IonContent, IonText, AppChipComponent],
  templateUrl: './filter-sheet.component.html',
  styleUrls: ['./filter-sheet.component.scss'],
})
export class FilterSheetComponent {
  // ID des Elements, das das Sheet öffnet
  trigger = input.required<string>();

  // Testdaten, noch ohne Filterlogik
  readonly sections: FilterSection[] = [
    { title: 'Layer', options: GARMENT_LAYERS },
    {
      title: 'Saison',
      options: [
        { value: 'spring', label: 'Frühling' },
        { value: 'summer', label: 'Sommer' },
        { value: 'autumn', label: 'Herbst' },
        { value: 'winter', label: 'Winter' },
        { value: 'transitional_season', label: 'Übergang' },
      ],
    },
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
    { title: 'Sonstiges', options: [{ value: 'favorite', label: 'Favoriten' }] },
  ];
}
