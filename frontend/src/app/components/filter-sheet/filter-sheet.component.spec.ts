import { ComponentFixture, TestBed } from '@angular/core/testing';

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

    expect(sectionTitles()).toEqual(['Saison', 'Status', 'Sonstiges']);
  });
});
