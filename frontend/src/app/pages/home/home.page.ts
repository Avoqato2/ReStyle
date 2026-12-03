import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProfileService } from '../../supabase/services/profile.service';
import { GarmentService } from '../../supabase/services/garment.service';

import { IonContent, IonText, IonItem, IonRouterOutlet } from '@ionic/angular';

import { addIcons } from 'ionicons';
import { camera } from 'ionicons/icons';
import { AuthPage } from '../auth/auth-form/auth-form.page';
import { CarouselComponent } from '../../components/carousel/carousel.component';
import { CardButtonsComponent } from '../../components/card-buttons/card-buttons.component';
import { ImageCardComponent } from '../../components/image-card/image-card.component';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonItem, IonContent, CarouselComponent, IonText, CardButtonsComponent, ImageCardComponent, RouterLink],
})
export class HomePage implements OnInit {
  private garmentService = inject(GarmentService);
  private routerOutlet = inject(IonRouterOutlet, { optional: true });

  garmentCount = signal<number>(0);

  component = AuthPage;
  constructor() {
    addIcons({ camera });
  }

  private readonly displayName = signal<string>('');
  private profileService = inject(ProfileService);

  async ngOnInit() {
    await this.getDisplayName();
  }

  //deaktiviert wischen wenn man im home-bereich ist
  ionViewDidEnter() {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = false;
    }
  }
  //wischen wieder aktivieren wenn man home verlässt, damit man es auf anderen pages wieder verwenden kann!
  ionViewWillLeave() {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = true;
    }
  }

  // wenn man displayName ändert und wieder auf Home zurückkommt
  async ionViewWillEnter() {
    await this.getDisplayName();
    await this.loadGarmentCount();
  }

  private async loadGarmentCount() {
    try {
      const items = await this.garmentService.getAll();
      this.garmentCount.set(items.length);
    } catch (error) {
      console.error('Fehler beim Laden der Kleidungsstück-Anzahl:', error);
    }
  }

  private async getDisplayName(): Promise<void> {
    try {
      const profile = await this.profileService.getOwn();
      if (profile.display_name) {
        this.displayName.set(profile.display_name);
        return;
      }
    } catch (error) {
      console.error('Profil konnte nicht geladen werden: ', error);
    }
  }
}
