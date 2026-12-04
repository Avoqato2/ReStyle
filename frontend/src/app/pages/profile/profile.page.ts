import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonAccordionGroup,
  IonAccordion,
  IonItem,
  IonLabel,
  IonText,
  IonIcon,
  IonRouterLink,
} from '@ionic/angular';
import { AppInputComponent } from '../../components/app-input/app-input.component';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { addIcons } from 'ionicons';
import { person, shapes, diamond } from 'ionicons/icons';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { RouterLink } from '@angular/router'; // <-- 1. Import hinzufügen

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
    IonRouterLink,
    RouterLink,
  ],
})
export class ProfilePage {
  private authService = inject(AuthService);

  readonly userEmail = computed(() => this.authService.user()?.email ?? '');

  constructor() {
    addIcons({ person, shapes, diamond });
  }
}
