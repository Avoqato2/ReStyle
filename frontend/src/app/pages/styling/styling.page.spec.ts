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

  it('shows the full top unless a jacket is selected', async () => {
    garmentServiceMock.getAll.mockResolvedValue([g('j1', 'outer'), g('t1', 'top')]);
    await component.loadGarments();
    fixture.detectChanges();
    const upper = () => fixture.nativeElement.querySelector('.styling-upper');
    expect(component.hasJacket()).toBe(false);
    expect(upper().classList).not.toContain('styling-upper--with-jacket');

    component.onSlideChange('outer', 1);
    fixture.detectChanges();
    expect(component.hasJacket()).toBe(true);
    expect(upper().classList).toContain('styling-upper--with-jacket');
  });

  describe('swiper sync', () => {
    type FakeSwiper = {
      activeIndex: number;
      allowTouchMove: boolean;
      slides: unknown[];
      update: ReturnType<typeof vi.fn>;
      slideTo: ReturnType<typeof vi.fn>;
    };
    type FakeEl = HTMLElement & {
      swiper?: FakeSwiper;
      initialSlide?: number;
      allowTouchMove?: boolean;
      initialize?: ReturnType<typeof vi.fn>;
    };

    function fakeSwiper(slideCount: number, activeIndex = 0): FakeSwiper {
      return {
        activeIndex,
        allowTouchMove: true,
        slides: new Array(slideCount),
        update: vi.fn(),
        slideTo: vi.fn(),
      };
    }

    function swiperEl(row: string): FakeEl {
      return fixture.nativeElement.querySelector(`swiper-container[data-row="${row}"]`);
    }

    // Simuliert ein registriertes, noch nicht gestartetes <swiper-container init="false">
    function makeInitializable(el: FakeEl, slideCount: number): void {
      el.initialize = vi.fn(() => {
        el.swiper = fakeSwiper(slideCount, el.initialSlide ?? 0);
      });
    }

    async function render(): Promise<void> {
      fixture.detectChanges();
      await fixture.whenStable();
    }

    beforeEach(async () => {
      garmentServiceMock.getAll.mockResolvedValue([g('t1', 'top'), g('t2', 'top'), g('b1', 'bottom')]);
      await component.loadGarments();
      await render();
    });

    it('initializes a new swiper with selected index and lock for its row', async () => {
      const top = swiperEl('top');
      makeInitializable(top, 2);
      component.onSlideChange('top', 1);
      component.setMode('outerShoes');
      await render();

      expect(top.initialize).toHaveBeenCalledTimes(1);
      expect(top.initialSlide).toBe(1);
      expect(top.allowTouchMove).toBe(false);
    });

    it('updates selection when the swiper emits swiperslidechange', async () => {
      const top = swiperEl('top');
      makeInitializable(top, 2);
      component.setMode('outerShoes');
      await render();

      top.dispatchEvent(new CustomEvent('swiperslidechange', { detail: [{ activeIndex: 1 }] }));

      expect(component.selectedIndex('top')).toBe(1);
    });

    it('toggles allowTouchMove on running swipers when the mode changes', async () => {
      const top = swiperEl('top');
      const bottom = swiperEl('bottom');
      top.swiper = fakeSwiper(2);
      bottom.swiper = fakeSwiper(1);

      component.setMode('outerShoes');
      await render();
      expect(top.swiper.allowTouchMove).toBe(false);
      expect(bottom.swiper.allowTouchMove).toBe(false);

      component.setMode('topBottom');
      await render();
      expect(top.swiper.allowTouchMove).toBe(true);
    });

    it('updates slides before moving to the reselected slide after reload', async () => {
      component.onSlideChange('top', 1);
      const top = swiperEl('top');
      const swiper = fakeSwiper(2, 1);
      swiper.update.mockImplementation(() => (swiper.slides = new Array(3)));
      top.swiper = swiper;

      // neues Teil vorne: t2 rutscht auf Index 2
      garmentServiceMock.getAll.mockResolvedValue([g('t0', 'top'), g('t1', 'top'), g('t2', 'top'), g('b1', 'bottom')]);
      await component.loadGarments();
      await render();

      expect(component.selectedIndex('top')).toBe(2);
      expect(swiper.update).toHaveBeenCalled();
      expect(swiper.slideTo).toHaveBeenCalledWith(2, 0, false);
      expect(swiper.update.mock.invocationCallOrder[0]).toBeLessThan(swiper.slideTo.mock.invocationCallOrder[0]);
    });
  });

  it('renders disabled "Look übernehmen" button', () => {
    const btn = fixture.nativeElement.querySelector('app-button.styling-apply');
    expect(btn?.textContent).toContain('Look übernehmen');
    expect(btn?.querySelector('ion-button')?.disabled).toBe(true);
  });
});
