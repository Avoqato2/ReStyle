import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AddGarmentPage } from './add-garment.page';
import { describe, beforeEach, it, expect, vi } from 'vitest';
import { NavController, ToastController } from '@ionic/angular';
import { CameraErrorCode } from '@capacitor/camera';
import { PhotoService } from '../../services/photo.service';

describe('AddGarmentPage', () => {
  let component: AddGarmentPage;
  let fixture: ComponentFixture<AddGarmentPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    fixture = TestBed.createComponent(AddGarmentPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('AddGarmentPage – Foto-Fehler', () => {
  let component: AddGarmentPage;
  const present = vi.fn();
  const toast = { create: vi.fn().mockResolvedValue({ present }) };
  const nav = { back: vi.fn() };
  const photo = { captureGarmentImage: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    toast.create.mockResolvedValue({ present });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: ToastController, useValue: toast },
        { provide: NavController, useValue: nav },
        { provide: PhotoService, useValue: photo },
      ],
    });
    component = TestBed.createComponent(AddGarmentPage).componentInstance;
  });

  it('zeigt Toast, wenn Foto nicht verarbeitet werden kann', async () => {
    photo.captureGarmentImage.mockRejectedValue(new Error('x'));
    await component.pickImage();
    expect(toast.create).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Foto konnte nicht verarbeitet werden' }),
    );
    expect(present).toHaveBeenCalled();
    expect(nav.back).toHaveBeenCalled();
  });

  it('bleibt im Formular, wenn schon ein Bild da ist', async () => {
    component.imageBlob.set(new Blob());
    photo.captureGarmentImage.mockRejectedValue(new Error('x'));
    await component.pickImage();
    expect(present).toHaveBeenCalled();
    expect(nav.back).not.toHaveBeenCalled();
  });

  it('zeigt keinen Toast, wenn die Kamera abgebrochen wird', async () => {
    photo.captureGarmentImage.mockRejectedValue({ code: CameraErrorCode.TakePhotoCancelled });
    await component.pickImage();
    expect(toast.create).not.toHaveBeenCalled();
  });
});
