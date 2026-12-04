import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonText, IonHeader, IonTitle, IonRouterLink } from '@ionic/angular';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { addIcons } from 'ionicons';
import { key, mail, megaphone } from 'ionicons/icons';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  imports: [
    RouterLink,
    IonTitle,
    IonHeader,
    IonText,
    IonContent,
    CommonModule,
    FormsModule,
    AppButtonComponent,
    IonRouterLink,
  ],
})
export class SettingsPage {
  private authService = inject(AuthService);
  readonly hasPassword = this.authService.hasPassword;
  constructor() {
    addIcons({ key, mail, megaphone });
  }
  async logOut(): Promise<void> {
    await this.authService.signOut();
  }
}
