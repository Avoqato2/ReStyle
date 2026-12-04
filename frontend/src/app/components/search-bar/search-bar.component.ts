import { Component, input, output } from '@angular/core';
import { IonSearchbar } from '@ionic/angular';

// Reine UI: liefert den Suchtext, die Seite entscheidet, was gesucht wird (Garments, später Outfits).
@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
  imports: [IonSearchbar],
})
export class SearchBarComponent {
  placeholder = input('Suchen …');
  searchChange = output<string>();

  handleInput(value: string | null | undefined): void {
    this.searchChange.emit(value ?? '');
  }
}
