import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { describe, beforeEach, it, expect } from 'vitest';

import { AppHeaderComponent } from './app-header.component';

describe('AppHeaderComponent', () => {
  let component: AppHeaderComponent;
  let fixture: ComponentFixture<AppHeaderComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppHeaderComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([
          { path: 'tabs/home', component: AppHeaderComponent },
          { path: 'add-garment', component: AppHeaderComponent },
        ]),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(AppHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render back button outside of /tabs routes', async () => {
    await router.navigateByUrl('/add-garment');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-back-button')).toBeTruthy();
  });

  it('should hide back button on /tabs routes', async () => {
    await router.navigateByUrl('/tabs/home');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-back-button')).toBeNull();
  });
});
