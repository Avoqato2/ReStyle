import { Component, computed, inject, signal } from '@angular/core';
import { addIcons } from 'ionicons';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonFabButton,
  IonIcon,
  IonGrid,
  IonRow,
  IonText,
  IonTitle,
  IonAccordion,
  IonAccordionGroup,
  IonItem,
  IonRouterOutlet,
} from '@ionic/angular';

import { GarmentService, type Garment, type GarmentFilter } from '../../supabase/services/garment.service';
import { CATEGORY_LABELS, GARMENT_LAYERS, GarmentLayer, LAYER_LABELS } from '../add-garment/garment.constants';
import { AppHeaderComponent } from '../../components/app-header/app-header.component';
import { GarmentCardComponent } from '../../components/garment-card/garment-card.component';
import { FilterSheetComponent } from '../../components/filter-sheet/filter-sheet.component';
import { SearchBarComponent } from '../../components/search-bar/search-bar.component';
import { optionsOutline, addCircle, addCircleOutline } from 'ionicons/icons';

export type GarmentWithUrl = Garment & {
  imageUrl?: string;
};

@Component({
  selector: 'app-garderobe',
  templateUrl: './garderobe.page.html',
  styleUrls: ['./garderobe.page.scss'],
  standalone: true,
  imports: [
    IonText,
    IonRow,
    IonGrid,
    IonIcon,
    IonFabButton,
    IonContent,
    IonAccordion,
    IonAccordionGroup,
    IonItem,
    CommonModule,
    FormsModule,
    RouterLink,
    GarmentCardComponent,
    FilterSheetComponent,
    IonTitle,
    SearchBarComponent,
  ],
})
export class GarderobePage {
  private routerOutlet = inject(IonRouterOutlet, { optional: true });

  constructor() {
    addIcons({ addCircle, optionsOutline, addCircleOutline });
  }

  public garmentService = inject(GarmentService);

  garments = signal<GarmentWithUrl[]>([]);
  isLoading = signal<boolean>(false);
  search = signal('');
  // Ob die Garderobe überhaupt Teile hat: unterscheidet „leer“ von „Suche/Filter ohne Treffer“.
  hasGarments = signal<boolean>(false);

  // Zuletzt im Filter-Sheet angewendeter Filter, leer = alle Teile
  filter = signal<GarmentFilter>({});
  hasActiveFilter = computed(() => Object.keys(this.filter()).length > 0);
  // Nur ein ungefiltertes Ergebnis zeigt, ob die Garderobe Teile hat
  private isUnfiltered = () => !this.search() && !this.hasActiveFilter();

  readonly layers = GARMENT_LAYERS;
  readonly categoryLabels = CATEGORY_LABELS;
  readonly layerLabels = LAYER_LABELS;

  // Standardmäßig alle Layer-Accordions geöffnet halten
  openAccordions = GARMENT_LAYERS.map((l) => l.value);

  // Garments automatisch nach Layer gruppieren
  garmentsByLayer = computed(() => {
    const grouped: Partial<Record<GarmentLayer, GarmentWithUrl[]>> = {};

    for (const garment of this.garments()) {
      const list = grouped[garment.layer] ?? [];
      list.push(garment);
      grouped[garment.layer] = list;
    }

    return grouped;
  });

  async ionViewWillEnter() {
    await this.loadGarments();
  }

  ionViewDidEnter() {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = false;
    }
  }
  ionViewWillLeave() {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = true;
    }
  }

  // Zählt Ladevorgänge: Nur die Antwort des letzten Aufrufs darf den Zustand setzen.
  private loadId = 0;

  async loadGarments() {
    const id = ++this.loadId;
    const isUnfiltered = this.isUnfiltered();
    try {
      this.isLoading.set(true);

      // Suche und Filter kombiniert (UND)
      const items = await this.garmentService.getAll({ ...this.filter(), search: this.search() });
      const paths = items.map((g) => g.image_path).filter(Boolean);
      const urls = await this.garmentService.getImageUrls(paths);
      if (id !== this.loadId) {
        return;
      }

      const itemsWithUrls: GarmentWithUrl[] = items.map((item) => ({
        ...item,
        imageUrl: urls[item.image_path],
      }));

      this.garments.set(itemsWithUrls);
      if (isUnfiltered) {
        this.hasGarments.set(items.length > 0);
      }
    } catch (error) {
      console.log('Fehler beim Laden der Garderobe: ', error);
    } finally {
      if (id === this.loadId) {
        this.isLoading.set(false);
      }
    }
  }

  async applyFilter(filter: GarmentFilter) {
    this.filter.set(filter);
    await this.loadGarments();
  }

  async onSearchChange(term: string) {
    this.search.set(term.trim());
    await this.loadGarments();
  }

  async deleteGarment(garmentId: string) {
    try {
      const deleteOutfits = false;
      await this.garmentService.delete(garmentId, { deleteOutfits });
      this.garments.update((list) => list.filter((g) => g.id !== garmentId));
      if (this.isUnfiltered()) {
        this.hasGarments.set(this.garments().length > 0);
      }
    } catch (error) {
      console.error('Fehler beim Löschen:', error);
    }
  }

  // Optimistisch umschalten, Position in der Liste bleibt bis zum nächsten Laden
  async toggleFavorite(garment: GarmentWithUrl) {
    const previous = garment.favorite;
    this.setFavoriteLocally(garment.id, !previous);
    try {
      await this.garmentService.setFavorite(garment.id, !previous);
    } catch (error) {
      this.setFavoriteLocally(garment.id, previous);
      console.error('Fehler beim Speichern des Favoriten:', error);
    }
  }

  private setFavoriteLocally(garmentId: string, favorite: boolean) {
    this.garments.update((list) => list.map((g) => (g.id === garmentId ? { ...g, favorite } : g)));
  }
}
