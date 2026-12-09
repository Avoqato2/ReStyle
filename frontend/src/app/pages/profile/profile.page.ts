import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PhotoService } from '../../services/photo.service';
import { ImageCropperComponent, type ImageCroppedEvent } from 'ngx-image-cropper';
import {
  IonContent,
  IonAccordionGroup,
  IonAccordion,
  IonItem,
  IonLabel,
  IonText,
  IonIcon,
  IonButton,
  IonModal,
} from '@ionic/angular';
import { RouterLink } from '@angular/router';
import { addIcons } from 'ionicons';
import { person, shapes, diamond, pencil, personCircle, folder, trash, camera, settings } from 'ionicons/icons';

import { AppInputComponent } from '../../components/app-input/app-input.component';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { ProfileService } from '../../supabase/services/profile.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
  imports: [
    ImageCropperComponent,
    IonButton,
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
    IonModal,
  ],
})
export class ProfilePage implements OnInit {
  // services
  private authService = inject(AuthService);
  private profileService = inject(ProfileService);
  private photoService = inject(PhotoService);

  readonly userEmail = computed(() => this.authService.user()?.email ?? '');

  // signal: aktualisiert dann automatisch
  readonly displayName = signal('');
  readonly toastMessage = signal('');
  readonly toastVisible = signal(false);
  readonly avatarUrl = this.profileService.avatarUrl;
  readonly avatarUploading = signal(false);

  private saveTimer?: ReturnType<typeof setTimeout>;

  readonly cropSource = signal<File | null>(null);
  private croppedBlob: Blob | null = null;

  readonly editOpen = signal(false);

  constructor() {
    addIcons({ settings, person, shapes, diamond, pencil, personCircle, folder, trash, camera });
  }

  async ngOnInit(): Promise<void> {
    void this.profileService.loadAvatar();
    try {
      const profile = await this.profileService.getOwn();
      this.displayName.set(profile.display_name ?? '');
    } catch {
      this.showMessage('Profil konnte nicht geladen werden.');
    }
  }

  closeEdit(): void {
    this.editOpen.set(false);
    this.cancelCrop();
  }

  async takeAvatar(): Promise<void> {
    let blob: Blob;
    try {
      blob = await this.photoService.captureAvatar();
      this.cropSource.set(new File([blob], 'avatar', { type: blob.type }));
    } catch {
      return;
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
    this.cropSource.set(file);
  }
  private async saveAvatar(file: Blob): Promise<void> {
    this.avatarUploading.set(true);
    try {
      await this.profileService.uploadAvatar(file);
    } catch {
      this.showMessage('Profilbild konnte nicht gespeichert werden.');
    } finally {
      this.avatarUploading.set(false);
    }
  }

  async deleteAvatar(): Promise<void> {
    this.avatarUploading.set(true);
    try {
      await this.profileService.removeAvatar();
      this.closeEdit();
    } catch {
      this.showMessage('Profilbild konnte nicht entfernt werden.');
    } finally {
      this.avatarUploading.set(false);
    }
  }

  onImageCropped(event: ImageCroppedEvent): void {
    this.croppedBlob = event.blob ?? null;
  }

  cancelCrop(): void {
    this.cropSource.set(null);
    this.croppedBlob = null;
  }

  async confirmCrop(): Promise<void> {
    if (!this.croppedBlob) return;
    await this.saveAvatar(this.croppedBlob);
    this.closeEdit();
  }

  showMessage(message: string): void {
    this.toastMessage.set(message);
    this.toastVisible.set(true);
  }
}
