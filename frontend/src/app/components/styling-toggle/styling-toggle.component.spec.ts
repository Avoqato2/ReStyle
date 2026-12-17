import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { StylingToggleComponent } from './styling-toggle.component';
import type { StylingMode } from '../../pages/styling/styling-state';

describe('StylingToggleComponent', () => {
  let fixture: ComponentFixture<StylingToggleComponent>;
  let buttons: () => HTMLButtonElement[];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [StylingToggleComponent] });
    fixture = TestBed.createComponent(StylingToggleComponent);
    fixture.componentRef.setInput('mode', 'topBottom');
    fixture.detectChanges();
    buttons = () => Array.from(fixture.nativeElement.querySelectorAll('button'));
  });

  it('marks the option of the current mode as pressed', () => {
    const [outerShoes, topBottom] = buttons();
    expect(outerShoes.getAttribute('aria-pressed')).toBe('false');
    expect(topBottom.getAttribute('aria-pressed')).toBe('true');
    expect(topBottom.classList).toContain('styling-toggle__option--active');
  });

  it('emits the selected mode on click', () => {
    const emitted: StylingMode[] = [];
    fixture.componentInstance.modeChange.subscribe((m) => emitted.push(m));

    buttons()[0].click();

    expect(emitted).toEqual(['outerShoes']);
  });

  it('labels both options for screen readers', () => {
    expect(buttons().map((b) => b.getAttribute('aria-label'))).toEqual([
      'Jacke und Schuhe swipen',
      'Oberteil und Hose swipen',
    ]);
  });
});
