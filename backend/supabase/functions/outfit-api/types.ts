import { z } from 'zod';

// Enums für Kleidungsstücke, müssen zu den Migrationen passen.
export const layer = z.enum(['outer', 'top', 'bottom', 'full_body', 'shoes']);
export const category = z.enum([
    // outer
    'jacket', 'blazer', 'coat',
    // top
    't_shirt', 'shirt', 'blouse', 'polo', 'tank_top', 'sweater', 'hoodie', 'cardigan',
    // bottom
    'jeans', 'trousers', 'shorts', 'skirt', 'leggings', 'sweatpants',
    // full_body
    'dress', 'jumpsuit',
    // shoes
    'sneakers', 'boots', 'sandals', 'heels', 'dress_shoes',
    // passt zu jedem Layer
    'other',
]);
export const color = z.enum([
    'black', 'white', 'grey', 'beige', 'brown',
    'red', 'pink', 'orange', 'yellow', 'green',
    'blue', 'purple', 'gold', 'silver', 'petrol',
    'turquoise', 'olive', 'multicolor',
]);
export const season = z.enum(['spring', 'summer', 'autumn', 'winter', 'transitional_season']);

// Ein Garment, wie es aus der DB kommt (nur die Spalten, die wir brauchen).
export const garmentRow = z.object({
    layer: layer,
    category: category,
    seasons: z.array(season),
    colors: z.array(color),
});
// Anfrage der App.
const chip = z.string().trim().min(1).max(30);
export const outfit_request = z.object({
    occasions: z.array(chip).max(10),
    seasons: z.array(season).max(5),
    styles: z.array(chip).max(10),
    prompt: z.string().trim().max(500).optional(),
});

export type IOutfitRequest = z.infer<typeof outfit_request>;
export type ILayer = z.infer<typeof layer>;
export type ICategory = z.infer<typeof category>;
export type ISeason = z.infer<typeof season>;
export type IColor = z.infer<typeof color>;
export type IGarmentRow = z.infer<typeof garmentRow>; // ein Garment aus der DB
export type IWardrobeRow = Omit<IGarmentRow, 'layer'> & { id: string }; // eine Zeile für die KI
export type IWardrobe = Record<ILayer, IWardrobeRow[]>; // gruppierte Garderobe, alle Layer immer vorhanden