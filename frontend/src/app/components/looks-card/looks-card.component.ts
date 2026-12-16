import { Component, computed, input, output } from '@angular/core';
import { IonIcon, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { heart, heartOutline } from 'ionicons/icons';
import type { Enums } from '../../supabase/supabase.types';

export type LookCardItem = { layer: Enums<'garment_layer'>; url: string | null };

@Component({
  selector: 'app-look-card',
  templateUrl: './looks-card.component.html',
  styleUrls: ['./looks-card.component.scss'],
  imports: [IonText, IonIcon],
})
export class LooksCardComponent {
  name = input<string | null>();
  favorite = input(false);
  items = input<LookCardItem[]>([]);

  cardClick = output<void>();
  favoriteClick = output<void>();

  // Nur Teile mit Bild anzeigen, Position kommt über die Layer-Klasse.
  visibleItems = computed(() => this.items().filter((item) => !!item.url));

  constructor() {
    addIcons({ heart, heartOutline });
  }

  onFavoriteClick(event: Event) {
    // Verhindert, dass der Klick auch die Karte öffnet.
    event.stopPropagation();
    this.favoriteClick.emit();
  }
}
