import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { IonButton, IonButtons, IonHeader, IonIcon, IonToolbar, IonBackButton } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-header',
  templateUrl: './app-header.component.html',
  styleUrls: ['./app-header.component.scss'],
  standalone: true,
  imports: [IonBackButton, IonHeader, IonToolbar, IonButtons, IonButton, IonIcon, RouterLink],
})
export class AppHeaderComponent {
  private readonly router = inject(Router);

  constructor() {
    addIcons({ chevronBackOutline });
  }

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
