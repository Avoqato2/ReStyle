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

  it('renders a chip for every option', () => {
    const optionCount = fixture.componentInstance.sections().reduce((sum, s) => sum + s.options.length, 0);

    expect(fixture.nativeElement.querySelectorAll('app-chip')).toHaveLength(optionCount);
  });

  const sectionTitles = (): string[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.filter-sheet__section-title') as NodeListOf<HTMLElement>).map(
      (el) => el.textContent?.trim() ?? '',
    );

  it('shows garment sections by default', () => {
    expect(sectionTitles()).toEqual(['Kategorien', 'Favoriten', 'Marke', 'Farbe', 'Material', 'Saison']);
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

    it('ignores toggle on sections without key', () => {
      cmp.toggle(section('Marke'), 'Zara');

      expect(cmp.isSelected(section('Marke'), 'Zara')).toBe(false);
    });

    it('disables brand and material chips only', () => {
      const chips = (title: string) =>
        Array.from(fixture.nativeElement.querySelectorAll('ion-accordion') as NodeListOf<HTMLElement>)
          .find((el) => el.querySelector('.filter-sheet__section-title')?.textContent?.trim() === title)!
          .querySelectorAll('ion-chip') as NodeListOf<HTMLElement & { disabled: boolean }>;

      expect(chips('Marke').length).toBeGreaterThan(0);
      expect(Array.from(chips('Marke')).every((c) => c.disabled)).toBe(true);
      expect(Array.from(chips('Material')).every((c) => c.disabled)).toBe(true);
      expect(Array.from(chips('Farbe')).some((c) => c.disabled)).toBe(false);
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
