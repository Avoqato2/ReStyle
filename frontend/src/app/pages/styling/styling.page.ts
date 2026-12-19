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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent, IonRouterOutlet, NavController, ToastController } from '@ionic/angular';

import { GarmentService } from '../../supabase/services/garment.service';
import { OutfitService } from '../../supabase/services/outfit.service';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { StylingToggleComponent } from '../../components/styling-toggle/styling-toggle.component';
import { CATEGORY_LABELS } from '../add-garment/garment.constants';
import {
  buildSlides,
  INITIAL_SELECTION,
  isRowActive,
  itemsFromSelection,
  reselect,
  selectedGarment,
  selectionFromItems,
  showsBottom,
  type StylingGarment,
  type StylingMode,
  type StylingRow,
  type StylingSelection,
  type StylingSlides,
} from './styling-state';

// Ausschnitt der Swiper-Element-API, den die Seite nutzt
type SwiperContainerElement = HTMLElement & {
  swiper?: {
    activeIndex: number;
    allowTouchMove: boolean;
    slides: unknown[];
    update(): void;
    slideTo(index: number, speed: number, runCallbacks: boolean): void;
  };
  initialSlide?: number;
  allowTouchMove?: boolean;
  initialize?: () => void;
};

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
  imports: [IonContent, NgTemplateOutlet, RouterLink, AppButtonComponent, StylingToggleComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class StylingPage {
  private routerOutlet = inject(IonRouterOutlet, { optional: true });
  private garmentService = inject(GarmentService);
  private outfitService = inject(OutfitService);
  private route = inject(ActivatedRoute);
  private navCtrl = inject(NavController);
  private toastCtrl = inject(ToastController);

  readonly categoryLabels = CATEGORY_LABELS;

  mode = signal<StylingMode>('topBottom');
  slides = signal<StylingSlides>(buildSlides([]));
  selection = signal<StylingSelection>(INITIAL_SELECTION);
  isLoading = signal<boolean>(false);

  headline = computed(() => HEADLINES[this.mode()]);
  bottomVisible = computed(() => showsBottom(this.slides(), this.selection()));
  // Bearbeiten-Modus: Outfit aus ?outfit=<id>, „Look übernehmen“ ersetzt dessen Teile
  editingOutfitId = signal<string | null>(null);
  isSaving = signal<boolean>(false);
  canApply = computed(() => this.editingOutfitId() !== null && !this.isSaving());

  hasJacket = computed(() => selectedGarment(this.slides(), this.selection(), 'outer') !== null);

  private swipers = viewChildren('swiper', { read: ElementRef });
  // Swiper, deren Start bereits angestoßen wurde (Listener nur einmal registrieren)
  private startedSwipers = new WeakSet<HTMLElement>();

  constructor() {
    // Swiper Element wird nicht per Template-Binding gesteuert: Bindings kommen erst nach dem
    // Start an, und allowTouchMove wirkt nur an der Instanz. Daher hier zentral synchronisieren.
    afterRenderEffect(() => {
      const selection = this.selection();
      const mode = this.mode();
      for (const ref of this.swipers()) {
        const el = ref.nativeElement as SwiperContainerElement;
        const row = el.dataset['row'] as StylingRow;
        const index = selection[row];
        const active = isRowActive(mode, row);

        if (!el.swiper) {
          this.startSwiper(el, row, index, active);
          continue;
        }
        el.swiper.allowTouchMove = active;
        // Neue/entfernte Slides kennt Swiper erst nach update(); sonst klemmt slideTo den Index.
        if (el.swiper.slides.length !== this.slidesFor(row).length) {
          el.swiper.update();
        }
        if (el.swiper.activeIndex !== index) {
          el.swiper.slideTo(index, 0, false);
        }
      }
    });
  }

  private startSwiper(el: SwiperContainerElement, row: StylingRow, index: number, active: boolean): void {
    // Ohne registriertes Swiper Element (z. B. Unit-Tests) gibt es kein initialize()
    if (!el.initialize || this.startedSwipers.has(el)) {
      return;
    }
    this.startedSwipers.add(el);
    el.initialSlide = index;
    el.allowTouchMove = active;
    el.addEventListener('swiperslidechange', (event) => {
      const [swiper] = (event as CustomEvent<[{ activeIndex: number }]>).detail;
      this.onSlideChange(row, swiper.activeIndex);
    });
    el.initialize();
  }

  // Zählt Ladevorgänge: Nur die Antwort des letzten Aufrufs darf den Zustand setzen.
  private loadId = 0;

  async ionViewWillEnter() {
    await this.loadGarments();
    // Tab-Seite bleibt gecacht: Param bei jedem Betreten neu lesen
    const outfitId = this.route.snapshot.queryParamMap.get('outfit');
    if (outfitId) {
      await this.loadOutfit(outfitId);
    } else {
      this.editingOutfitId.set(null);
    }
  }

  async loadOutfit(id: string): Promise<void> {
    try {
      const outfit = await this.outfitService.getById(id);
      if (!outfit) {
        this.editingOutfitId.set(null);
        await this.showError('Outfit konnte nicht geladen werden');
        return;
      }
      const items = await this.outfitService.getItems(id);
      this.selection.set(selectionFromItems(this.slides(), items));
      this.editingOutfitId.set(id);
    } catch (error) {
      console.log('Fehler beim Laden des Outfits: ', error);
      this.editingOutfitId.set(null);
      await this.showError('Outfit konnte nicht geladen werden');
    }
  }

  async applyLook(): Promise<void> {
    const id = this.editingOutfitId();
    if (!id || this.isSaving()) {
      return;
    }
    this.isSaving.set(true);
    try {
      await this.outfitService.saveItems(id, itemsFromSelection(this.slides(), this.selection()));
      this.navCtrl.back();
    } catch (error) {
      console.log('Fehler beim Speichern des Looks: ', error);
      await this.showError('Look konnte nicht gespeichert werden');
    } finally {
      this.isSaving.set(false);
    }
  }

  private async showError(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 3000, color: 'danger' });
    await toast.present();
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
