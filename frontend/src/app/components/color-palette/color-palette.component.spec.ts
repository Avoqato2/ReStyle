import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ChipOption } from '../../filters/filter-sections';
import { ColorPaletteComponent } from './color-palette.component';

describe('ColorPaletteComponent', () => {
  let component: ColorPaletteComponent;
  let fixture: ComponentFixture<ColorPaletteComponent>;

  const options: ChipOption[] = [
    { value: 'black', label: 'Schwarz' },
    { value: 'white', label: 'Weiß' },
    { value: 'foo', label: 'Foo' },
  ];

  const swatches = (): HTMLButtonElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.color-palette__swatch'));
  const swatch = (value: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`.color-palette__swatch--${value}`);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ColorPaletteComponent],
    });
    fixture = TestBed.createComponent(ColorPaletteComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
  });

  it('renders a swatch per option', () => {
    expect(swatches()).toHaveLength(3);
  });

  it('labels swatches for screen readers', () => {
    expect(swatches()[0].getAttribute('aria-label')).toBe('Schwarz');
    expect(swatches()[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('toggles selection on click', () => {
    swatch('black').click();
    fixture.detectChanges();

    expect(component.selected()).toEqual(['black']);
    expect(swatch('black').classList).toContain('color-palette__swatch--selected');
    expect(swatch('black').getAttribute('aria-pressed')).toBe('true');
    expect(swatch('black').querySelector('ion-icon[name="checkmark"]')).not.toBeNull();

    swatch('black').click();
    fixture.detectChanges();

    expect(component.selected()).toEqual([]);
    expect(swatch('black').querySelector('ion-icon')).toBeNull();
  });

  it('keeps other selected values', () => {
    fixture.componentRef.setInput('selected', ['white']);
    fixture.detectChanges();

    swatch('black').click();

    expect(component.selected()).toEqual(['white', 'black']);
  });

  it('marks light colors', () => {
    expect(swatch('white').classList).toContain('color-palette__swatch--light');
    expect(swatch('black').classList).not.toContain('color-palette__swatch--light');
  });

  it('renders unknown values without crashing', () => {
    expect(swatch('foo')).not.toBeNull();

    swatch('foo').click();

    expect(component.selected()).toEqual(['foo']);
  });
});
