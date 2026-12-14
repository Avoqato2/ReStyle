import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonText, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { trashOutline, chevronForwardOutline, heart, heartOutline } from 'ionicons/icons';
import type { Enums } from '../../supabase/supabase.types';

const LAYER_PLACEHOLDERS: Record<Enums<'garment_layer'>, string> = {
  outer: 'assets/icon/carousel/jacken.svg',
  top: 'assets/icon/carousel/oberteile.svg',
  bottom: 'assets/icon/carousel/unterteile.svg',
  full_body: 'assets/icon/carousel/einteiler.svg',
  shoes: 'assets/icon/carousel/schuhe.svg',
};

@Component({
  selector: 'app-garment-card',
  templateUrl: './garment-card.component.html',
  styleUrls: ['./garment-card.component.scss'],
  standalone: true,
  imports: [IonText, IonIcon, RouterLink],
})
export class GarmentCardComponent {
  garmentId = input.required<string>();
  garmentImageUrl = input<string | undefined>();
  garmentName = input<string | null | undefined>();
  garmentLayer = input<string | null | undefined>();
  garmentCategory = input<string | null | undefined>();
  garmentFavorite = input<boolean>(false);
  garmentLayerValue = input<Enums<'garment_layer'>>();

  // Wird bei neuer URL automatisch zurückgesetzt
  imageFailed = linkedSignal({ source: this.garmentImageUrl, computation: () => false });
  showPlaceholder = computed(() => !this.garmentImageUrl() || this.imageFailed());
  placeholderSrc = computed(() => {
    const layer = this.garmentLayerValue();
    return layer ? LAYER_PLACEHOLDERS[layer] : undefined;
  });

  deleteClick = output<void>();
  favoriteClick = output<void>();

  constructor() {
    addIcons({ trashOutline, chevronForwardOutline, heart, heartOutline });
  }

  onDeleteClick(event: Event) {
    event.stopPropagation();
    event.preventDefault();
    this.deleteClick.emit();
  }

  onFavoriteClick(event: Event) {
    // Verhindert, dass der routerLink der Card die Edit-Seite öffnet
    event.stopPropagation();
    event.preventDefault();
    this.favoriteClick.emit();
  }
}
