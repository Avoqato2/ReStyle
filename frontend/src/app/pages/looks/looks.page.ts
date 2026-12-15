import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonRouterOutlet,
  IonTitle,
  IonIcon,
  IonText,
  IonFabButton,
  IonSpinner,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
} from '@ionic/angular';
import { optionsOutline, addCircle, options, addCircleOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { RouterLink } from '@angular/router';
import { OutfitService, OutfitWithPreview } from '../../supabase/services/outfit.service';
import { SUPABASE_CLIENT } from '../../supabase/supabase.client';

@Component({
  selector: 'app-looks',
  templateUrl: './looks.page.html',
  styleUrls: ['./looks.page.scss'],
  imports: [
    IonBadge,
    IonLabel,
    IonItem,
    IonList,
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
  private supabase = inject(SUPABASE_CLIENT);

  outfits = signal<OutfitWithPreview[]>([]);
  isLoading = signal(false);
  loadError = signal<string | null>(null);

  imageUrl(path: string | null): string | null {
    if (!path) return null;
    return this.supabase.storage.from('BUCKET_NAME').getPublicUrl(path).data.publicUrl;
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
      this.outfits.set(await this.outfitService.getAll());
    } catch {
      this.loadError.set('Looks konnten nicht geladen werden.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
