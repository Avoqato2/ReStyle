import { Component, input, model } from '@angular/core';
import { IonChip } from '@ionic/angular';

@Component({
  selector: 'app-chip',
  standalone: true,
  imports: [IonChip],
  templateUrl: './app-chip.component.html',
  styleUrls: ['./app-chip.component.scss'],
})
export class AppChipComponent {
  variant = input<'primary' | 'secondary'>('primary');
  selected = model<boolean>(false);
  disabled = input<boolean>(false);

  toggle(): void {
    if (this.disabled()) return;
    this.selected.update((value) => !value);
  }
}
