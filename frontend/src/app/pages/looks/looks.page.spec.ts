import { IonRouterOutlet } from '@ionic/angular';
import { LooksPage } from './looks.page';
import { TestBed } from '@angular/core/testing';

// In beforeEach:
await TestBed.configureTestingModule({
  imports: [LooksPage],
  providers: [
    {
      provide: IonRouterOutlet,
      useValue: { swipeGesture: true },
    },
  ],
}).compileComponents();
