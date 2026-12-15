import { ComponentFixture, TestBed } from '@angular/core/testing';

import { vi } from 'vitest';

import type { GarmentFilter } from '../../supabase/services/garment.service';
import type { FilterSection } from '../../filters/filter-sections';
import { FilterSheetComponent } from './filter-sheet.component';

describe('FilterSheetComponent', () => {
  let fixture: ComponentFixture<FilterSheetComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FilterSheetComponent],
    });
    fixture = TestBed.createComponent(FilterSheetComponent);
    fixture.componentRef.setInput('trigger', 'open-filter');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('opens at half screen height', () => {
    const modal = fixture.nativeElement.querySelector('ion-modal') as HTMLElement & {
      initialBreakpoint?: number;
      breakpoints?: number[];
    };

    expect(modal.initialBreakpoint).toBe(0.5);
    expect(modal.breakpoints).toEqual([0, 0.5, 1]);
  });

  it('renders a chip for every non-palette option', () => {
    const optionCount = fixture.componentInstance
      .sections()
      .filter((s) => s.display !== 'swatches')
      .reduce((sum, s) => sum + s.options.length, 0);

    expect(fixture.nativeElement.querySelectorAll('app-chip')).toHaveLength(optionCount);
  });

  const sectionTitles = (): string[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.filter-sheet__section-title') as NodeListOf<HTMLElement>).map(
      (el) => el.textContent?.trim() ?? '',
    );

  it('shows garment sections by default', () => {
    expect(sectionTitles()).toEqual(['Kategorien', 'Favoriten', 'Farbe', 'Saison']);
  });

  it('renders the color section as palette', () => {
    const colorSection = Array.from(
      fixture.nativeElement.querySelectorAll('ion-accordion') as NodeListOf<HTMLElement>,
    ).find((el) => el.querySelector('.filter-sheet__section-title')?.textContent?.trim() === 'Farbe')!;

    expect(colorSection.querySelector('app-color-palette')).not.toBeNull();
    expect(colorSection.querySelector('app-chip')).toBeNull();
  });

  it('shows outfit sections for type outfit', () => {
    fixture.componentRef.setInput('type', 'outfit');
    fixture.detectChanges();

    expect(sectionTitles()).toEqual(['Saison', 'Status', 'Favoriten']);
  });

  describe('selection', () => {
    let cmp: FilterSheetComponent;
    let emitted: GarmentFilter[];
    const section = (title: string): FilterSection => cmp.sections().find((s) => s.title === title)!;

    beforeEach(() => {
      cmp = fixture.componentInstance;
      emitted = [];
      cmp.applied.subscribe((f) => emitted.push(f));
      // dismiss braucht ein präsentiertes Modal, im Test nur abfangen
      fixture.nativeElement.querySelector('ion-modal').dismiss = vi.fn().mockResolvedValue(true);
    });

    it('palette selection lands in colors filter', () => {
      cmp.setValues(section('Farbe'), ['blue', 'red']);
      cmp.apply();

      expect(emitted.at(-1)).toEqual({ colors: ['blue', 'red'] });
    });

    it('palette shows draft colors', () => {
      cmp.setValues(section('Farbe'), ['blue']);

      expect(cmp.selectedValues(section('Farbe'))).toEqual(['blue']);

      cmp.discardDraft();

      expect(cmp.selectedValues(section('Farbe'))).toEqual([]);
    });

    it('reset clears palette selection', () => {
      cmp.setValues(section('Farbe'), ['blue']);
      cmp.reset();

      expect(cmp.selectedValues(section('Farbe'))).toEqual([]);
    });

    it('emits garment filter on apply', () => {
      cmp.toggle(section('Farbe'), 'blue');
      cmp.apply();

      expect(emitted).toEqual([{ colors: ['blue'] }]);
    });

    it('toggle twice removes the value', () => {
      cmp.toggle(section('Farbe'), 'blue');
      cmp.toggle(section('Farbe'), 'blue');

      expect(cmp.isSelected(section('Farbe'), 'blue')).toBe(false);
    });

    it('reset clears selection and emits empty filter', () => {
      cmp.toggle(section('Farbe'), 'blue');
      cmp.apply();
      cmp.reset();

      expect(emitted.at(-1)).toEqual({});
      expect(cmp.isSelected(section('Farbe'), 'blue')).toBe(false);
    });

    it('reset without selection emits empty filter', () => {
      cmp.reset();

      expect(emitted).toEqual([{}]);
    });

    it('discardDraft restores last applied selection', () => {
      cmp.toggle(section('Farbe'), 'blue');
      cmp.apply();
      cmp.toggle(section('Farbe'), 'red');
      cmp.discardDraft();

      expect(cmp.isSelected(section('Farbe'), 'blue')).toBe(true);
      expect(cmp.isSelected(section('Farbe'), 'red')).toBe(false);
    });
  });
});
