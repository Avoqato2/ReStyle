import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GarderobePage } from './garderobe.page';
import { GarmentService, type Garment } from '../../supabase/services/garment.service';

describe('GarderobePage', () => {
  let component: GarderobePage;
  let fixture: ComponentFixture<GarderobePage>;
  let garmentServiceMock: Record<'getAll' | 'getImageUrls' | 'delete' | 'setFavorite', ReturnType<typeof vi.fn>>;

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

    expect(garmentServiceMock.getAll).toHaveBeenLastCalledWith({ colors: ['blue'], search: '' });
  });

  it('combines search and filter', async () => {
    await component.applyFilter({ colors: ['blue'] });
    await component.onSearchChange('jeans');

    expect(garmentServiceMock.getAll).toHaveBeenLastCalledWith({ colors: ['blue'], search: 'jeans' });
  });

  it('keeps hasGarments when filter and search match nothing', async () => {
    component.hasGarments.set(true);
    garmentServiceMock.getAll.mockResolvedValue([]);

    await component.applyFilter({ favorite: true });
    await component.onSearchChange('xy');
    fixture.detectChanges();

    expect(component.hasGarments()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Keine Teile zu „xy“ mit deinen Filtern gefunden.');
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

  // ion-accordion übernimmt den offenen Zustand der Gruppe nur beim ersten Laden der Gruppe:
  // neu erzeugte Accordions blieben nach dem Zurücksetzen der Suche zugeklappt.
  it('keeps layer accordions in the DOM when a search hides them', async () => {
    const top = { id: 't1', layer: 'top', category: 't_shirt', image_path: 'u/t1.jpg', name: 'Shirt' };
    const bottom = { id: 'b1', layer: 'bottom', category: 'jeans', image_path: 'u/b1.jpg', name: 'Jeans' };
    const accordion = (layer: string) =>
      Array.from(fixture.nativeElement.querySelectorAll('ion-accordion')).find(
        (a) => (a as { value?: string }).value === layer,
      );

    garmentServiceMock.getAll.mockResolvedValue([top, bottom]);
    await component.ionViewWillEnter();
    fixture.detectChanges();
    const bottomBefore = accordion('bottom');
    expect(bottomBefore).toBeTruthy();

    garmentServiceMock.getAll.mockResolvedValue([top]);
    await component.onSearchChange('shirt');
    fixture.detectChanges();
    expect((accordion('bottom') as HTMLElement).classList).toContain('ion-hide');

    garmentServiceMock.getAll.mockResolvedValue([top, bottom]);
    await component.onSearchChange('');
    fixture.detectChanges();

    expect(accordion('bottom')).toBe(bottomBefore);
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

  it('shows filter hint instead of empty wardrobe when filter matches nothing', async () => {
    component.hasGarments.set(true);
    await component.applyFilter({ favorite: true });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Keine Teile passen zu deinen Filtern');
    expect(fixture.nativeElement.textContent).not.toContain('Meine Garderobe ist noch leer');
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
