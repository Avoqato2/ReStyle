import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchBarComponent } from './search-bar.component';

describe('SearchBarComponent', () => {
  let component: SearchBarComponent;
  let fixture: ComponentFixture<SearchBarComponent>;

  const searchbar = (): HTMLIonSearchbarElement => fixture.nativeElement.querySelector('ion-searchbar');
  const triggerInput = (value: string | null) =>
    searchbar().dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchBarComponent],
    });
    fixture = TestBed.createComponent(SearchBarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('uses "Suchen …" as default placeholder', () => {
    expect(searchbar().placeholder).toBe('Suchen …');
  });

  it('passes the placeholder input to ion-searchbar', () => {
    fixture.componentRef.setInput('placeholder', 'Kleidungsnamen suchen …');
    fixture.detectChanges();

    expect(searchbar().placeholder).toBe('Kleidungsnamen suchen …');
  });

  it('sets a debounce of 300 ms', () => {
    expect(searchbar().debounce).toBe(300);
  });

  it('emits the entered text on ionInput', () => {
    const spy = vi.fn();
    component.searchChange.subscribe(spy);

    triggerInput('jeans');

    expect(spy).toHaveBeenCalledWith('jeans');
  });

  it('emits an empty string when the value is null', () => {
    const spy = vi.fn();
    component.searchChange.subscribe(spy);

    triggerInput(null);

    expect(spy).toHaveBeenCalledWith('');
  });
});
