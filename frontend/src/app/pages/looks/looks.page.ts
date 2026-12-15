import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonRouterOutlet, IonTitle, IonIcon, IonText, IonFabButton } from '@ionic/angular';

@Component({
  selector: 'app-looks',
  templateUrl: './looks.page.html',
  styleUrls: ['./looks.page.scss'],
  imports: [IonFabButton, IonText, IonIcon, IonContent, IonTitle, CommonModule, FormsModule],
})
export class LooksPage {
  private routerOutlet = inject(IonRouterOutlet, { optional: true });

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
