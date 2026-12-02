import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonRouterOutlet } from '@ionic/angular';

@Component({
  selector: 'app-styling',
  templateUrl: './styling.page.html',
  styleUrls: ['./styling.page.scss'],
  imports: [
    IonContent,
    IonTitle,
    IonToolbar,
    IonHeader,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    CommonModule,
    FormsModule,
  ],
})
export class StylingPage {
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
