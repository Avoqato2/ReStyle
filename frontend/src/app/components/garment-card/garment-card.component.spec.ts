import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { GarmentCardComponent } from './garment-card.component';
import { describe, beforeEach, it, expect, vi } from 'vitest';

describe('GarmentCardComponent', () => {
  let component: GarmentCardComponent;
  let fixture: ComponentFixture<GarmentCardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(GarmentCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('garmentId', 'test-id');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  function favoriteIcon(): HTMLElement & { name?: string } {
    return fixture.nativeElement.querySelector('.favoriteIcon');
  }

  it('zeigt outlined Herz, wenn kein Favorit', () => {
    expect(favoriteIcon().name).toBe('heart-outline');
  });

  it('zeigt gefülltes Herz, wenn Favorit', () => {
    fixture.componentRef.setInput('garmentFavorite', true);
    fixture.detectChanges();
    expect(favoriteIcon().name).toBe('heart');
  });

  it('emittiert favoriteClick und stoppt die Navigation', () => {
    const emitted = vi.fn();
    component.favoriteClick.subscribe(emitted);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    const stopSpy = vi.spyOn(event, 'stopPropagation');

    favoriteIcon().dispatchEvent(event);

    expect(emitted).toHaveBeenCalledOnce();
    expect(stopSpy).toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  describe('Placeholder', () => {
    function query(selector: string): HTMLImageElement | null {
      return fixture.nativeElement.querySelector(selector);
    }

    it('zeigt Layer-Placeholder ohne Bild-URL', () => {
      fixture.componentRef.setInput('garmentLayerValue', 'shoes');
      fixture.detectChanges();

      expect(query('.garmentPhoto')).toBeNull();
      expect(query('.placeholder img')?.getAttribute('src')).toBe('assets/icon/carousel/schuhe.svg');
    });

    it('zeigt das Bild, wenn eine URL vorhanden ist', () => {
      fixture.componentRef.setInput('garmentImageUrl', 'https://example.test/a.png');
      fixture.detectChanges();

      expect(query('.garmentPhoto')).not.toBeNull();
      expect(query('.placeholder')).toBeNull();
    });

    it('zeigt Placeholder, wenn das Bild nicht lädt', () => {
      fixture.componentRef.setInput('garmentImageUrl', 'https://example.test/a.png');
      fixture.componentRef.setInput('garmentLayerValue', 'top');
      fixture.detectChanges();

      query('.garmentPhoto')?.dispatchEvent(new Event('error'));
      fixture.detectChanges();

      expect(query('.garmentPhoto')).toBeNull();
      expect(query('.placeholder img')?.getAttribute('src')).toBe('assets/icon/carousel/oberteile.svg');
    });
  });
});
