import { z } from "zod";

// Enums für Kleidungsstücke:
export const layer = z.enum(["outer", "top", "bottom", "full_body", "shoes"]);
export const category = z.enum([
    //outer
    "jacket", "blazer", "coat",
    //top
    "t_shirt", "shirt", "blouse", "polo", "tank_top", "sweater", "hoodie", "cardigan",
    //bottom
    "jeans", "trousers", "shorts", "skirt", "leggings", "sweatpants",
    //Full body
    "dress", "jumpsuit",
    //shoes
    "sneakers", "boots", "sandals", "heels", "dress_shoes",
    //nothing else
    "other",
]);
export const color = z.enum([
    "black", "white", "grey", "beige", "brown",
    "red", "pink", "orange", "yellow", "green",
    "blue", "purple", "gold", "silver", "petrol",
    "turquoise", "olive", "multicolor",
]);
export const season = z.enum([
    "spring", "summer", "autumn", "winter",
    "transitional_season",
]);
export const garmentRow = z.object({
    layer: layer,
    category: category,
    seasons: z.array(season),
    colors: z.array(color),
});
export const outfit_request = z.object({
    occasions: z.array(chip),
    seasons: z.array(season),
    styles: z.array(chip),
    prompt: z.string().trim().max(500).optional(),
})
const chip = z.string().trim().min(1).max(30);

export type IOutfitRequest = z.infer<typeof outfit_request>;
export type ICategory = z.infer<typeof category>;
export type ISeason   = z.infer<typeof season>;
export type IColor    = z.infer<typeof color>;
export type ILayer = z.infer<typeof layer>;
export type IGarmentRow = z.infer<typeof garmentRow>;           // ein Garment aus der DB
export type IWardrobeRow = Omit<IGarmentRow, 'layer'> & { id: string }; // eine Zeile für die KI