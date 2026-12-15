import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonRouterOutlet, IonTitle, IonIcon, IonText, IonFabButton } from '@ionic/angular';
import { optionsOutline, addCircle, options, addCircleOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-looks',
  templateUrl: './looks.page.html',
  styleUrls: ['./looks.page.scss'],
  imports: [RouterLink, IonFabButton, IonText, IonIcon, IonContent, IonTitle, CommonModule, FormsModule],
})
export class LooksPage {
  private routerOutlet = inject(IonRouterOutlet, { optional: true });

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
}
