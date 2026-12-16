import { Component, computed, inject, input, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { IonBackButton, IonButton, IonButtons, IonHeader, IonIcon, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { personCircle } from 'ionicons/icons';

import { ProfileService } from '../../supabase/services/profile.service';

export type HeaderVariant = 'main' | 'sub';

@Component({
  selector: 'app-header',
  templateUrl: './app-header.component.html',
  styleUrls: ['./app-header.component.scss'],
  standalone: true,
  imports: [IonBackButton, IonHeader, IonToolbar, IonButtons, IonButton, IonIcon, RouterLink],
})
export class AppHeaderComponent implements OnInit {
  variant = input<HeaderVariant>('main');
  backHref = input<string>('/');

  private readonly router = inject(Router);
  private readonly profileService = inject(ProfileService);

  readonly avatarUrl = this.profileService.avatarUrl;

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  readonly showBackButton = computed(() => {
    const cleanUrl = this.currentUrl().split('?')[0];
    return !cleanUrl.startsWith('/tabs');
  });

  constructor() {
    addIcons({ personCircle });
  }

  ngOnInit(): void {
    if (this.variant() === 'main') {
      void this.profileService.loadAvatar();
    }
  }
}
