import { Component, inject, input, OnInit } from '@angular/core';
import { IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonIcon } from '@ionic/angular';
import { RouterLink } from '@angular/router';
import { ProfileService } from '../../supabase/services/profile.service';
import { addIcons } from 'ionicons';
import { personCircle } from 'ionicons/icons';

export type HeaderVariant = 'main' | 'sub';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonIcon, RouterLink],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent implements OnInit {
  variant = input<HeaderVariant>('main');
  backHref = input<string>('/');

  private profileService = inject(ProfileService);
  readonly avatarUrl = this.profileService.avatarUrl;

  constructor() {
    addIcons({ personCircle });
  }

  ngOnInit(): void {
    if (this.variant() === 'main') {
      void this.profileService.loadAvatar();
    }
  }
}
