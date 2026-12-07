import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonAccordionGroup, IonAccordion, IonItem, IonLabel, IonText, IonIcon } from '@ionic/angular';
import { RouterLink } from '@angular/router';
import { addIcons } from 'ionicons';
import { person, shapes, diamond, pencil, personCircle } from 'ionicons/icons';

import { AppInputComponent } from '../../components/app-input/app-input.component';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { ProfileService } from '../../supabase/services/profile.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  imports: [
    AppButtonComponent,
    IonIcon,
    AppInputComponent,
    IonText,
    IonLabel,
    IonItem,
    IonContent,
    CommonModule,
    FormsModule,
    IonAccordionGroup,
    IonAccordion,
    RouterLink,
  ],
})
export class ProfilePage implements OnInit {
  private authService = inject(AuthService);
  private profileService = inject(ProfileService);

  readonly userEmail = computed(() => this.authService.user()?.email ?? '');

  // Signals statt Felder: Änderungen nach einem await werden sonst (zoneless) nicht gerendert.
  readonly displayName = signal('');
  readonly toastMessage = signal('');
  readonly toastVisible = signal(false);
  readonly avatarUrl = signal('');
  readonly avatarUploading = signal(false);

  private saveTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    addIcons({ person, shapes, diamond, pencil, personCircle });
  }

  async ngOnInit(): Promise<void> {
    try {
      const profile = await this.profileService.getOwn();
      this.displayName.set(profile.display_name ?? '');
      if (profile.avatar_path) {
        this.avatarUrl.set(await this.profileService.getAvatarUrl(profile.avatar_path));
      }
    } catch {
      this.showMessage('Profil konnte nicht geladen werden.');
    }
  }

  onDisplayNameChange(value: string): void {
    this.displayName.set(value);
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.changeDisplayName(), 500);
  }

  async changeDisplayName(): Promise<void> {
    const name = this.displayName().trim();
    if (!name) return;

    try {
      await this.profileService.update({ display_name: name });
      this.toastVisible.set(false);
    } catch {
      this.showMessage('Benutzername konnte nicht gespeichert werden.');
    }
  }

  async onAvatarSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // damit dieselbe Datei erneut gewählt werden kann
    if (!file) return;

    this.avatarUploading.set(true);
    try {
      const profile = await this.profileService.uploadAvatar(file);
      if (profile.avatar_path) {
        this.avatarUrl.set(await this.profileService.getAvatarUrl(profile.avatar_path));
      }
    } catch {
      this.showMessage('Profilbild konnte nicht gespeichert werden.');
    } finally {
      this.avatarUploading.set(false);
    }
  }

  showMessage(message: string): void {
    this.toastMessage.set(message);
    this.toastVisible.set(true);
  }
}
