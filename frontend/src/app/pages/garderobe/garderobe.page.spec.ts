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

  it('loads without search term initially', async () => {
    await component.ionViewWillEnter();

    expect(garmentServiceMock.getAll).toHaveBeenLastCalledWith({ search: '' });
  });

  it('passes the search term to getAll', async () => {
    await component.onSearchChange('jeans');

    expect(garmentServiceMock.getAll).toHaveBeenLastCalledWith({ search: 'jeans' });
  });

  it('shows the no-results text for an active search', async () => {
    component.hasGarments.set(true);
    garmentServiceMock.getAll.mockResolvedValue([]);

    await component.onSearchChange('xy');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Keine Teile zu „xy“ gefunden.');
    expect(el.querySelector('.emptyGarderobe')).toBeNull();
    expect(el.querySelector('app-search-bar')).toBeTruthy();
  });

  it('shows the empty wardrobe without search bar when nothing exists', async () => {
    garmentServiceMock.getAll.mockResolvedValue([]);

    await component.ionViewWillEnter();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.emptyGarderobe')).toBeTruthy();
    expect(el.querySelector('app-search-bar')).toBeNull();
  });

  it('ignores an outdated search response that arrives last', async () => {
    let resolveOld!: (v: unknown[]) => void;
    const garment = { id: 'g1', layer: 'top', category: 't_shirt', image_path: 'u/g1.jpg', name: 'Shirt' };
    garmentServiceMock.getAll
      .mockImplementationOnce(() => new Promise((r) => (resolveOld = r)))
      .mockResolvedValueOnce([garment]);
    component.hasGarments.set(true);

    const oldSearch = component.onSearchChange('xy');
    await component.onSearchChange('');
    resolveOld([]);
    await oldSearch;

    expect(component.garments().map((g) => g.id)).toEqual(['g1']);
    expect(component.hasGarments()).toBe(true);
    expect(component.isLoading()).toBe(false);
  });

  it('keeps the list instead of the loading text while searching', () => {
    component.hasGarments.set(true);
    component.isLoading.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Garderobe wird geladen');
  });

  it('shows the loading text on the initial load', () => {
    component.isLoading.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Garderobe wird geladen');
  });

  it('trims the search term', async () => {
    await component.onSearchChange('  jeans ');

    expect(component.search()).toBe('jeans');
    expect(garmentServiceMock.getAll).toHaveBeenLastCalledWith({ search: 'jeans' });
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
