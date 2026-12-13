import { GARMENT_CATEGORIES, GARMENT_COLORS, GARMENT_MATERIALS } from '../pages/add-garment/garment.constants';
import type { FilterKey } from './garment-filter';

export type ChipOption = { value: string; label: string };
// icon = Ionicons-Name, muss in addIcons (filter-sheet.component.ts) registriert sein.
// Ohne key: Platzhalter, Chips deaktiviert und ohne Filterwirkung.
export type FilterSection = { title: string; icon: string; key?: FilterKey; options: ChipOption[] };

const SEASON_SECTION: FilterSection = {
  title: 'Saison',
  icon: 'leaf',
  key: 'seasons',
  options: [
    { value: 'spring', label: 'Frühling' },
    { value: 'summer', label: 'Sommer' },
    { value: 'autumn', label: 'Herbst' },
    { value: 'winter', label: 'Winter' },
    { value: 'transitional_season', label: 'Übergang' },
  ],
};

const FAVORITE_SECTION: FilterSection = {
  title: 'Sonstiges',
  icon: 'heart',
  key: 'favorite',
  options: [{ value: 'favorite', label: 'Favoriten' }],
};

export const GARMENT_SECTIONS: FilterSection[] = [
  { title: 'Kategorien', icon: 'options', key: 'categories', options: GARMENT_CATEGORIES },
  { title: 'Favoriten', icon: 'options', key: 'favorite', options: [{ value: 'favorite', label: 'Nur Favoriten' }] },
  {
    title: 'Marke',
    icon: 'options',
    // Platzhalter mit Testdaten, später aus den eigenen Garments laden
    options: [
      { value: 'Zara', label: 'Zara' },
      { value: 'H&M', label: 'H&M' },
      { value: 'Nike', label: 'Nike' },
      { value: "Levi's", label: "Levi's" },
      { value: 'Mango', label: 'Mango' },
    ],
  },
  { title: 'Farbe', icon: 'options', key: 'colors', options: GARMENT_COLORS },
  // Platzhalter, noch ohne Filterlogik
  { title: 'Material', icon: 'options', options: GARMENT_MATERIALS },
  SEASON_SECTION,
];

// Kein Status-Chip gewählt = alle Outfits
export const OUTFIT_SECTIONS: FilterSection[] = [
  SEASON_SECTION,
  {
    title: 'Status',
    icon: 'options',
    key: 'status',
    options: [
      { value: 'complete', label: 'Vollständig' },
      { value: 'incomplete', label: 'Unvollständig' },
    ],
  },
  FAVORITE_SECTION,
];
