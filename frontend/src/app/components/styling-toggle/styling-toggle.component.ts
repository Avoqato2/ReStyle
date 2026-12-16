import { Component, input, output } from '@angular/core';
import type { StylingMode } from '../../pages/styling/styling-state';

@Component({
  selector: 'app-styling-toggle',
  templateUrl: './styling-toggle.component.html',
  styleUrls: ['./styling-toggle.component.scss'],
})
export class StylingToggleComponent {
  mode = input.required<StylingMode>();
  modeChange = output<StylingMode>();

  select(mode: StylingMode): void {
    this.modeChange.emit(mode);
  }
}
