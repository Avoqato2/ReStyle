import type { Garment } from '../../supabase/services/garment.service';

export type StylingMode = 'outerShoes' | 'topBottom';
export type StylingRow = 'outer' | 'top' | 'bottom' | 'shoes';
export type StylingGarment = Garment & { imageUrl?: string };

// outer: null = Slide „ohne Jacke“. top enthält auch Kleider (full_body).
export type StylingSlides = {
  outer: (StylingGarment | null)[];
  top: StylingGarment[];
  bottom: StylingGarment[];
  shoes: StylingGarment[];
};

// Slide-Index je Ebene
export type StylingSelection = Record<StylingRow, number>;

export const INITIAL_SELECTION: StylingSelection = { outer: 0, top: 0, bottom: 0, shoes: 0 };

const ACTIVE_ROWS: Record<StylingMode, StylingRow[]> = {
  outerShoes: ['outer', 'shoes'],
  topBottom: ['top', 'bottom'],
};

export function buildSlides(garments: StylingGarment[]): StylingSlides {
  const byLayer = (layer: Garment['layer']) => garments.filter((g) => g.layer === layer);
  return {
    outer: [null, ...byLayer('outer')],
    top: [...byLayer('top'), ...byLayer('full_body')],
    bottom: byLayer('bottom'),
    shoes: byLayer('shoes'),
  };
}

export function isRowActive(mode: StylingMode, row: StylingRow): boolean {
  return ACTIVE_ROWS[mode].includes(row);
}

export function selectedGarment(
  slides: StylingSlides,
  selection: StylingSelection,
  row: StylingRow,
): StylingGarment | null {
  return slides[row][selection[row]] ?? null;
}

export function showsBottom(slides: StylingSlides, selection: StylingSelection): boolean {
  return selectedGarment(slides, selection, 'top')?.layer !== 'full_body';
}

// Nach dem Neuladen dieselben Teile gewählt lassen; fehlt ein Teil, zurück auf den Anfang.
export function reselect(prev: StylingSlides, prevSelection: StylingSelection, next: StylingSlides): StylingSelection {
  const indexIn = (row: StylingRow): number => {
    const id = selectedGarment(prev, prevSelection, row)?.id;
    if (!id) return 0;
    const index = next[row].findIndex((g) => g?.id === id);
    return index < 0 ? 0 : index;
  };
  return { outer: indexIn('outer'), top: indexIn('top'), bottom: indexIn('bottom'), shoes: indexIn('shoes') };
}
