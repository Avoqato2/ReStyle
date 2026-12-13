import type { GarmentFilter } from '../../supabase/services/garment.service';
import type { Enums } from '../../supabase/supabase.types';

// Welchem Filterfeld eine Section zugeordnet ist. 'status' gibt es nur bei Outfits.
export type FilterKey = 'categories' | 'colors' | 'seasons' | 'favorite' | 'status';

// Ausgewählte Chip-Werte pro Filterfeld
export type FilterSelection = Partial<Record<FilterKey, string[]>>;

// Baut aus der Chip-Auswahl einen GarmentFilter. Leere Felder werden weggelassen.
export function toGarmentFilter(selection: FilterSelection): GarmentFilter {
  const filter: GarmentFilter = {};

  if (selection.categories?.length) {
    filter.categories = selection.categories as Enums<'garment_category'>[];
  }
  if (selection.colors?.length) {
    filter.colors = selection.colors as Enums<'garment_color'>[];
  }
  if (selection.seasons?.length) {
    filter.seasons = selection.seasons as Enums<'garment_season'>[];
  }
  if (selection.favorite?.length) {
    filter.favorite = true;
  }

  return filter;
}
