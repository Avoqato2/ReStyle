import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LooksPage } from './looks.page';
import { OutfitService, type OutfitWithPreview } from '../../supabase/services/outfit.service';
import { GarmentService } from '../../supabase/services/garment.service';

// Minimales Outfit für die Tests, nicht benötigte Spalten fehlen bewusst.
function outfit(id: string, items: OutfitWithPreview['outfit_items'] = [], favorite = false): OutfitWithPreview {
  return { id, name: `Look ${id}`, favorite, is_complete: true, outfit_items: items } as unknown as OutfitWithPreview;
}

describe('LooksPage', () => {
  let component: LooksPage;
  let fixture: ComponentFixture<LooksPage>;
  let outfitServiceMock: Record<'getAll' | 'setFavorite', ReturnType<typeof vi.fn>>;
  let garmentServiceMock: Record<'getImageUrls', ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    outfitServiceMock = {
      getAll: vi.fn().mockResolvedValue([]),
      setFavorite: vi.fn().mockResolvedValue(undefined),
    };
    garmentServiceMock = {
      getImageUrls: vi.fn().mockResolvedValue({}),
    };

    await TestBed.configureTestingModule({
      imports: [LooksPage],
      providers: [
        provideRouter([]),
        { provide: OutfitService, useValue: outfitServiceMock },
        { provide: GarmentService, useValue: garmentServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LooksPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('loadOutfits', () => {
    it('lädt Outfits und deren Bild-URLs', async () => {
      const looks = [
        outfit('o1', [
          { layer: 'top', garment: { id: 'g1', image_path: 'u/top.png' } },
          { layer: 'shoes', garment: { id: 'g2', image_path: 'u/shoes.png' } },
        ]),
      ];
      outfitServiceMock.getAll.mockResolvedValue(looks);
      garmentServiceMock.getImageUrls.mockResolvedValue({ 'u/top.png': 'url-top', 'u/shoes.png': 'url-shoes' });

      await component.loadOutfits();

      expect(component.outfits()).toEqual(looks);
      expect(garmentServiceMock.getImageUrls).toHaveBeenCalledWith(['u/top.png', 'u/shoes.png']);
      expect(component.imageUrls()).toEqual({ 'u/top.png': 'url-top', 'u/shoes.png': 'url-shoes' });
      expect(component.isLoading()).toBe(false);
    });

    it('übergibt doppelte Pfade nur einmal und ignoriert fehlende Bilder', async () => {
      outfitServiceMock.getAll.mockResolvedValue([
        outfit('o1', [
          { layer: 'bottom', garment: { id: 'g1', image_path: 'u/jeans.png' } },
          { layer: 'top', garment: null },
        ]),
        outfit('o2', [
          { layer: 'bottom', garment: { id: 'g1', image_path: 'u/jeans.png' } },
          { layer: 'shoes', garment: { id: 'g3', image_path: null } },
        ]),
      ]);

      await component.loadOutfits();

      expect(garmentServiceMock.getImageUrls).toHaveBeenCalledWith(['u/jeans.png']);
    });

    it('setzt eine Fehlermeldung, wenn das Laden fehlschlägt', async () => {
      outfitServiceMock.getAll.mockRejectedValue(new Error('fail'));

      await component.loadOutfits();

      expect(component.loadError()).toBe('Looks konnten nicht geladen werden.');
      expect(component.isLoading()).toBe(false);
    });

    it('setzt eine alte Fehlermeldung beim erneuten Laden zurück', async () => {
      component.loadError.set('alt');

      await component.loadOutfits();

      expect(component.loadError()).toBeNull();
    });
  });

  it('lädt beim Betreten der Seite', async () => {
    outfitServiceMock.getAll.mockClear();

    await component.ionViewWillEnter();

    expect(outfitServiceMock.getAll).toHaveBeenCalledTimes(1);
  });

  describe('cardItems', () => {
    it('ordnet jedem Layer seine URL zu, ohne Bild null', () => {
      component.imageUrls.set({ 'u/top.png': 'url-top' });
      const look = outfit('o1', [
        { layer: 'top', garment: { id: 'g1', image_path: 'u/top.png' } },
        { layer: 'bottom', garment: { id: 'g2', image_path: 'u/fehlt.png' } },
        { layer: 'shoes', garment: null },
      ]);

      expect(component.cardItems(look)).toEqual([
        { layer: 'top', url: 'url-top' },
        { layer: 'bottom', url: null },
        { layer: 'shoes', url: null },
      ]);
    });
  });

  describe('toggleFavorite', () => {
    const look = outfit('o1');

    beforeEach(() => {
      component.outfits.set([look]);
    });

    it('schaltet Favorit um und ruft setFavorite', async () => {
      await component.toggleFavorite(look);

      expect(outfitServiceMock.setFavorite).toHaveBeenCalledWith('o1', true);
      expect(component.outfits()[0].favorite).toBe(true);
    });

    it('setzt bei Fehler auf den alten Wert zurück', async () => {
      outfitServiceMock.setFavorite.mockRejectedValueOnce(new Error('fail'));
      vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await component.toggleFavorite(look);

      expect(component.outfits()[0].favorite).toBe(false);
    });
  });

  it('zeigt den Leerzustand ohne Looks', async () => {
    await component.loadOutfits();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Noch keine Looks vorhanden.');
  });
});
