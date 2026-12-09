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
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { IonButton, IonButtons, IonHeader, IonIcon, IonToolbar, IonBackButton } from '@ionic/angular';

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
export class AppHeaderComponent {
  private readonly router = inject(Router);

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
}
