import { describe, expect, it } from 'vitest';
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
  type StylingRow,
} from './styling-state';

function g(id: string, layer: StylingGarment['layer']): StylingGarment {
  return {
    id,
    user_id: 'user-1',
    image_path: `user-1/${id}.webp`,
    layer,
    category: 'other',
    name: null,
    colors: [],
    seasons: [],
    brand: null,
    material: null,
    size_label: null,
    notes: null,
    favorite: false,
    created_at: '2026-12-15T00:00:00Z',
  };
}

const ROWS: StylingRow[] = ['outer', 'top', 'bottom', 'shoes'];

describe('styling-state', () => {
  it('buildSlides puts "ohne Jacke" first and dresses after tops', () => {
    const s = buildSlides([
      g('d1', 'full_body'),
      g('t1', 'top'),
      g('j1', 'outer'),
      g('b1', 'bottom'),
      g('s1', 'shoes'),
    ]);
    expect(s.outer.map((x) => x?.id ?? null)).toEqual([null, 'j1']);
    expect(s.top.map((x) => x.id)).toEqual(['t1', 'd1']);
    expect(s.bottom.map((x) => x.id)).toEqual(['b1']);
    expect(s.shoes.map((x) => x.id)).toEqual(['s1']);
  });

  it('isRowActive maps modes to rows', () => {
    expect(ROWS.filter((r) => isRowActive('outerShoes', r))).toEqual(['outer', 'shoes']);
    expect(ROWS.filter((r) => isRowActive('topBottom', r))).toEqual(['top', 'bottom']);
  });

  it('showsBottom is false when a dress is selected', () => {
    const s = buildSlides([g('t1', 'top'), g('d1', 'full_body')]);
    expect(showsBottom(s, { ...INITIAL_SELECTION, top: 0 })).toBe(true);
    expect(showsBottom(s, { ...INITIAL_SELECTION, top: 1 })).toBe(false);
  });

  it('starts on a dress when there are no tops', () => {
    const s = buildSlides([g('d1', 'full_body')]);
    expect(selectedGarment(s, INITIAL_SELECTION, 'top')?.id).toBe('d1');
    expect(showsBottom(s, INITIAL_SELECTION)).toBe(false);
  });

  it('selectedGarment returns null for "ohne Jacke" and empty rows', () => {
    const s = buildSlides([g('j1', 'outer')]);
    expect(selectedGarment(s, INITIAL_SELECTION, 'outer')).toBeNull();
    expect(selectedGarment(s, INITIAL_SELECTION, 'shoes')).toBeNull();
  });

  it('reselect keeps selected ids and falls back to 0 for removed ones', () => {
    const prev = buildSlides([g('t1', 'top'), g('t2', 'top'), g('s1', 'shoes'), g('s2', 'shoes')]);
    const next = buildSlides([g('t0', 'top'), g('t1', 'top'), g('t2', 'top'), g('s1', 'shoes')]);
    const sel = reselect(prev, { outer: 0, top: 1, bottom: 0, shoes: 1 }, next);
    expect(sel).toEqual({ outer: 0, top: 2, bottom: 0, shoes: 0 });
  });

  it('selectionFromItems selects saved garments per row', () => {
    const s = buildSlides([g('j1', 'outer'), g('t1', 'top'), g('t2', 'top'), g('b1', 'bottom'), g('s1', 'shoes')]);
    expect(
      selectionFromItems(s, [
        { layer: 'outer', garment_id: 'j1' },
        { layer: 'top', garment_id: 't2' },
        { layer: 'bottom', garment_id: 'b1' },
        { layer: 'shoes', garment_id: 's1' },
      ]),
    ).toEqual({ outer: 1, top: 1, bottom: 0, shoes: 0 });
  });

  it('selectionFromItems puts a dress into the top row', () => {
    const s = buildSlides([g('t1', 'top'), g('d1', 'full_body')]);
    const sel = selectionFromItems(s, [{ layer: 'full_body', garment_id: 'd1' }]);
    expect(sel.top).toBe(1);
    expect(showsBottom(s, sel)).toBe(false);
  });

  it('selectionFromItems falls back to 0 for missing garments and no jacket', () => {
    const s = buildSlides([g('j1', 'outer'), g('t1', 'top')]);
    expect(selectionFromItems(s, [{ layer: 'top', garment_id: 'deleted' }])).toEqual(INITIAL_SELECTION);
  });

  it('itemsFromSelection returns jacket, top, bottom and shoes', () => {
    const s = buildSlides([g('j1', 'outer'), g('t1', 'top'), g('b1', 'bottom'), g('s1', 'shoes')]);
    expect(itemsFromSelection(s, { outer: 1, top: 0, bottom: 0, shoes: 0 })).toEqual([
      { layer: 'outer', garment_id: 'j1' },
      { layer: 'top', garment_id: 't1' },
      { layer: 'bottom', garment_id: 'b1' },
      { layer: 'shoes', garment_id: 's1' },
    ]);
  });

  it('itemsFromSelection skips "ohne Jacke", bottom under a dress and empty rows', () => {
    const s = buildSlides([g('d1', 'full_body'), g('b1', 'bottom')]);
    expect(itemsFromSelection(s, INITIAL_SELECTION)).toEqual([{ layer: 'full_body', garment_id: 'd1' }]);
  });
});
