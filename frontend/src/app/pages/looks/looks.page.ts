import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonRouterOutlet, IonTitle, IonIcon, IonText, IonFabButton, IonSpinner } from '@ionic/angular';
import { optionsOutline, addCircle, options, addCircleOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { RouterLink } from '@angular/router';
import { OutfitService, OutfitWithPreview } from '../../supabase/services/outfit.service';
import { GarmentService } from '../../supabase/services/garment.service';
import { LooksCardComponent, LookCardItem } from '../../components/looks-card/looks-card.component';

@Component({
  selector: 'app-looks',
  templateUrl: './looks.page.html',
  styleUrls: ['./looks.page.scss'],
  imports: [
    LooksCardComponent,
    IonSpinner,
    RouterLink,
    IonFabButton,
    IonText,
    IonIcon,
    IonContent,
    IonTitle,
    CommonModule,
    FormsModule,
  ],
})
export class LooksPage {
  private routerOutlet = inject(IonRouterOutlet, { optional: true });
  private outfitService = inject(OutfitService);
  private garmentService = inject(GarmentService);

  outfits = signal<OutfitWithPreview[]>([]);
  isLoading = signal(false);
  loadError = signal<string | null>(null);
  imageUrls = signal<Record<string, string>>({});

  search = signal('');

  cardItems(outfit: OutfitWithPreview): LookCardItem[] {
    return outfit.outfit_items.map((item) => ({ layer: item.layer, url: this.imageUrl(item.garment?.image_path) }));
  }

  constructor() {
    addIcons({ optionsOutline, options, addCircle, addCircleOutline });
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

  async ionViewWillEnter() {
    await this.loadOutfits();
  }

  async loadOutfits(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(null);
    try {
      const outfits = await this.outfitService.getAll();
      console.log(
        'items',
        outfits.map((o) => o.outfit_items),
      );

      this.outfits.set(outfits);

      const paths = outfits
        .flatMap((o) => o.outfit_items.map((item) => item.garment?.image_path))
        .filter((p): p is string => !!p);
      console.log('paths', paths);

      const urls = await this.garmentService.getImageUrls([...new Set(paths)]);
      console.log('urls', urls);
      this.imageUrls.set(urls);
    } catch {
      this.loadError.set('Looks konnten nicht geladen werden.');
    } finally {
      this.isLoading.set(false);
    }
  }

  imageUrl(path: string | null | undefined): string | null {
    return path ? (this.imageUrls()[path] ?? null) : null;
  }

  async toggleFavorite(outfit: OutfitWithPreview) {
    const previous = outfit.favorite;
    this.setFavoriteLocally(outfit.id, !previous);
    try {
      await this.outfitService.setFavorite(outfit.id, !previous);
    } catch (error) {
      this.setFavoriteLocally(outfit.id, previous);
      console.error('Fehler beim Speichern des Favoriten:', error);
    }
  }

  private setFavoriteLocally(outfitId: string, favorite: boolean) {
    this.outfits.update((list) => list.map((o) => (o.id === outfitId ? { ...o, favorite } : o)));
  }
}
