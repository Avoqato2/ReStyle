import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IonContent, IonRouterOutlet } from '@ionic/angular';

import { GarmentService } from '../../supabase/services/garment.service';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { CATEGORY_LABELS } from '../add-garment/garment.constants';
import {
  buildSlides,
  INITIAL_SELECTION,
  isRowActive,
  reselect,
  showsBottom,
  type StylingGarment,
  type StylingMode,
  type StylingRow,
  type StylingSelection,
  type StylingSlides,
} from './styling-state';

const HEADLINES: Record<StylingMode, string> = {
  outerShoes: 'Runde deinen Look mit einer Jacke und Schuhen ab.',
  topBottom: 'Kombiniere Oberteil und Hose.',
};

// outer ist nie leer (Slide „ohne Jacke“)
const EMPTY_LABELS: Record<Exclude<StylingRow, 'outer'>, string> = {
  top: 'Noch keine Oberteile oder Kleider',
  bottom: 'Noch keine Unterteile',
  shoes: 'Noch keine Schuhe',
};

@Component({
  selector: 'app-styling',
  templateUrl: './styling.page.html',
  styleUrls: ['./styling.page.scss'],
  imports: [IonContent, NgTemplateOutlet, RouterLink, AppButtonComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class StylingPage {
  private routerOutlet = inject(IonRouterOutlet, { optional: true });
  private garmentService = inject(GarmentService);

  readonly categoryLabels = CATEGORY_LABELS;

  mode = signal<StylingMode>('topBottom');
  slides = signal<StylingSlides>(buildSlides([]));
  selection = signal<StylingSelection>(INITIAL_SELECTION);
  isLoading = signal<boolean>(false);

  headline = computed(() => HEADLINES[this.mode()]);
  bottomVisible = computed(() => showsBottom(this.slides(), this.selection()));

  private swipers = viewChildren('swiper', { read: ElementRef });

  constructor() {
    // Nach dem Neuladen kann sich der Index des gewählten Teils verschieben (reselect):
    // Swiper ohne Animation auf die gewählte Slide setzen.
    afterRenderEffect(() => {
      const selection = this.selection();
      for (const ref of this.swipers()) {
        const el = ref.nativeElement as HTMLElement & {
          swiper?: { activeIndex: number; slideTo(index: number, speed: number): void };
        };
        const row = el.dataset['row'] as StylingRow;
        if (el.swiper && el.swiper.activeIndex !== selection[row]) {
          el.swiper.slideTo(selection[row], 0);
        }
      }
    });
  }

  // Zählt Ladevorgänge: Nur die Antwort des letzten Aufrufs darf den Zustand setzen.
  private loadId = 0;

  async ionViewWillEnter() {
    await this.loadGarments();
  }

  ionViewDidEnter() {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = false;
    }
  }

  ionViewWillLeave() {
    if (this.routerOutlet) {
      this.routerOutlet.swipeGesture = true;
    }
  }

  setMode(mode: StylingMode): void {
    this.mode.set(mode);
  }

  isActive(row: StylingRow): boolean {
    return isRowActive(this.mode(), row);
  }

  onSlideChange(row: StylingRow, index: number): void {
    this.selection.update((s) => ({ ...s, [row]: index }));
  }

  slidesFor(row: StylingRow): (StylingGarment | null)[] {
    return this.slides()[row];
  }

  selectedIndex(row: StylingRow): number {
    return this.selection()[row];
  }

  emptyLabel(row: StylingRow): string {
    return row === 'outer' ? '' : EMPTY_LABELS[row];
  }

  async loadGarments(): Promise<void> {
    const id = ++this.loadId;
    try {
      this.isLoading.set(true);
      const items = await this.garmentService.getAll();
      const urls = await this.garmentService.getImageUrls(items.map((g) => g.image_path).filter(Boolean));
      if (id !== this.loadId) {
        return;
      }

      const next = buildSlides(items.map((item) => ({ ...item, imageUrl: urls[item.image_path] })));
      this.selection.set(reselect(this.slides(), this.selection(), next));
      this.slides.set(next);
    } catch (error) {
      console.log('Fehler beim Laden der Garderobe: ', error);
    } finally {
      if (id === this.loadId) {
        this.isLoading.set(false);
      }
    }
  }
}
