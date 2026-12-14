import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GarderobePage } from './garderobe.page';
import { GarmentService, type Garment } from '../../supabase/services/garment.service';

describe('GarderobePage', () => {
  let component: GarderobePage;
  let fixture: ComponentFixture<GarderobePage>;
  let garmentServiceMock: Record<'getAll' | 'getImageUrls' | 'delete', ReturnType<typeof vi.fn>>;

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

  it('reloads garments with applied filter', async () => {
    await component.applyFilter({ colors: ['blue'] });

    expect(garmentServiceMock.getAll).toHaveBeenLastCalledWith({ colors: ['blue'] });
  });

  it('shows filter hint instead of empty wardrobe when filter matches nothing', async () => {
    await component.applyFilter({ favorite: true });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Keine Teile passen zu deinen Filtern');
    expect(fixture.nativeElement.textContent).not.toContain('Meine Garderobe ist noch leer');
  });
});
