import { IonRouterOutlet } from '@ionic/angular';
import { TestBed } from '@angular/core/testing';
import { StylingPage } from './styling.page';

// In beforeEach:
await TestBed.configureTestingModule({
  imports: [StylingPage],
  providers: [
    {
      provide: IonRouterOutlet,
      useValue: { swipeGesture: true },
    },
  ],
}).compileComponents();
