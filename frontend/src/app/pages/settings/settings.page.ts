import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonText, IonRouterLink, IonModal } from '@ionic/angular';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { addIcons } from 'ionicons';
import { key, mail, megaphone, chevronForward } from 'ionicons/icons';
import { RouterLink } from '@angular/router';
import { ProfileService } from '../../supabase/services/profile.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  imports: [IonModal, RouterLink, IonText, IonContent, CommonModule, FormsModule, AppButtonComponent, IonRouterLink],
})
export class SettingsPage {
  private authService = inject(AuthService);
  readonly hasPassword = this.authService.hasPassword;
  private profileService = inject(ProfileService);

  readonly deleteOpen = signal(false);
  readonly deleting = signal(false);
  readonly deleteError = signal('');

  constructor() {
    addIcons({ key, mail, megaphone, chevronForward });
  }
  async logOut(): Promise<void> {
    await this.authService.signOut();
  }
  async deleteUser(): Promise<void> {
    this.deleting.set(true);
    this.deleteError.set('');
    try {
      await this.profileService.deleteAccount();
      this.deleteOpen.set(false);
      await this.authService.signOut();
    } catch {
      this.deleteError.set('Konto konnte nicht gelöscht werden.');
    } finally {
      this.deleting.set(false);
    }
  }
}
