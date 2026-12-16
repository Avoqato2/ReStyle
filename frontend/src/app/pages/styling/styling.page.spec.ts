import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StylingPage } from './styling.page';
import { GarmentService, type Garment } from '../../supabase/services/garment.service';

function g(id: string, layer: Garment['layer'], imagePath = `${id}.jpg`): Garment {
  return {
    id,
    user_id: 'user-1',
    image_path: imagePath,
    layer,
    category: 'other',
    name: null,
    colors: [],
    seasons: [],
    brand: null,
    material: null,
    size_label: null,
    notes: null,
    favorite: false,
    created_at: '2026-12-15T00:00:00Z',
  };
}

describe('StylingPage', () => {
  let component: StylingPage;
  let fixture: ComponentFixture<StylingPage>;
  let garmentServiceMock: Record<'getAll' | 'getImageUrls', ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    garmentServiceMock = {
      getAll: vi.fn().mockResolvedValue([]),
      getImageUrls: vi.fn().mockResolvedValue({}),
    };

    await TestBed.configureTestingModule({
      imports: [StylingPage],
      providers: [provideRouter([]), { provide: GarmentService, useValue: garmentServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(StylingPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('starts in topBottom mode with matching headline', () => {
    expect(component.mode()).toBe('topBottom');
    expect(fixture.nativeElement.textContent).toContain('Kombiniere Oberteil und Hose.');
  });

  it('switches headline and active rows when mode changes', () => {
    component.setMode('outerShoes');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Runde deinen Look mit einer Jacke und Schuhen ab.');
    expect(component.isActive('outer')).toBe(true);
    expect(component.isActive('top')).toBe(false);
  });

  it('loads garments with image urls into slides', async () => {
    garmentServiceMock.getAll.mockResolvedValue([g('t1', 'top', 'a.jpg')]);
    garmentServiceMock.getImageUrls.mockResolvedValue({ 'a.jpg': 'https://signed/a' });
    await component.loadGarments();
    expect(component.slides().top[0].imageUrl).toBe('https://signed/a');
  });

  it('hides bottom row when a dress is selected', async () => {
    garmentServiceMock.getAll.mockResolvedValue([g('t1', 'top'), g('d1', 'full_body'), g('b1', 'bottom')]);
    await component.loadGarments();
    component.onSlideChange('top', 1);
    expect(component.bottomVisible()).toBe(false);
  });

  it('shows empty hint with add button for an empty row', async () => {
    garmentServiceMock.getAll.mockResolvedValue([g('t1', 'top'), g('b1', 'bottom')]);
    await component.loadGarments();
    fixture.detectChanges();
    const empty = fixture.nativeElement.querySelector('[data-row="shoes"] .styling-empty');
    expect(empty?.textContent).toContain('Teil hinzufügen');
  });

  it('renders placeholder when an image url is missing', async () => {
    garmentServiceMock.getAll.mockResolvedValue([g('t1', 'top', 'missing.jpg')]);
    garmentServiceMock.getImageUrls.mockResolvedValue({});
    await component.loadGarments();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-row="top"] .styling-placeholder')).not.toBeNull();
  });

  it('moves the swiper to the reselected slide after reload', async () => {
    garmentServiceMock.getAll.mockResolvedValue([g('t1', 'top'), g('t2', 'top')]);
    await component.loadGarments();
    fixture.detectChanges();
    component.onSlideChange('top', 1);

    const el = fixture.nativeElement.querySelector('swiper-container[data-row="top"]');
    const slideTo = vi.fn();
    el.swiper = { activeIndex: 1, slideTo };

    // neues Teil vorne: t2 rutscht auf Index 2
    garmentServiceMock.getAll.mockResolvedValue([g('t0', 'top'), g('t1', 'top'), g('t2', 'top')]);
    await component.loadGarments();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.selectedIndex('top')).toBe(2);
    expect(slideTo).toHaveBeenCalledWith(2, 0);
  });

  it('renders disabled "Look übernehmen" button', () => {
    const btn = fixture.nativeElement.querySelector('app-button.styling-apply');
    expect(btn?.textContent).toContain('Look übernehmen');
    expect(btn?.querySelector('ion-button')?.disabled).toBe(true);
  });
});
