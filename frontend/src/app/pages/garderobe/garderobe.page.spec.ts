import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GarderobePage } from './garderobe.page';
import { GarmentService, type Garment } from '../../supabase/services/garment.service';

describe('GarderobePage', () => {
  let component: GarderobePage;
  let fixture: ComponentFixture<GarderobePage>;
  let garmentServiceMock: {
    getAll: ReturnType<typeof vi.fn>;
    getImageUrls: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    setFavorite: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    garmentServiceMock = {
      getAll: vi.fn().mockResolvedValue([]),
      getImageUrls: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue(undefined),
      setFavorite: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [GarderobePage],
      providers: [provideRouter([]), { provide: GarmentService, useValue: garmentServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(GarderobePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('toggleFavorite', () => {
    const garment = { id: 'g1', favorite: false } as Garment;

    beforeEach(() => {
      component.garments.set([garment]);
    });

    it('schaltet Favorit um und ruft setFavorite', async () => {
      await component.toggleFavorite(garment);

      expect(garmentServiceMock.setFavorite).toHaveBeenCalledWith('g1', true);
      expect(component.garments()[0].favorite).toBe(true);
    });

    it('setzt bei Fehler auf den alten Wert zurück', async () => {
      garmentServiceMock.setFavorite.mockRejectedValueOnce(new Error('fail'));
      vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await component.toggleFavorite(garment);

      expect(component.garments()[0].favorite).toBe(false);
    });
  });
});
