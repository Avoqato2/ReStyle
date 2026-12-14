import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppChipComponent } from './app-chip.component';

describe('AppChipComponent', () => {
  let component: AppChipComponent;
  let fixture: ComponentFixture<AppChipComponent>;
  let chip: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppChipComponent],
    });
    fixture = TestBed.createComponent(AppChipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    chip = fixture.nativeElement.querySelector('ion-chip');
  });

  it('is unselected with primary variant by default', () => {
    expect(component.variant()).toBe('primary');
    expect(component.selected()).toBe(false);
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(chip.classList).not.toContain('app-chip__control--selected');
  });

  it('toggles selected on click', () => {
    chip.click();
    fixture.detectChanges();

    expect(component.selected()).toBe(true);
    expect(chip.classList).toContain('app-chip__control--selected');

    chip.click();
    fixture.detectChanges();

    expect(component.selected()).toBe(false);
  });

  it('does not toggle when disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    chip.click();
    fixture.detectChanges();

    expect(component.selected()).toBe(false);
  });

  it('passes the variant as color', () => {
    fixture.componentRef.setInput('variant', 'secondary');
    fixture.detectChanges();

    expect((chip as HTMLElement & { color?: string }).color).toBe('secondary');
  });
});
