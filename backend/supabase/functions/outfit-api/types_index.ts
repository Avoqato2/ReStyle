import {z} from "zod";
import {category, color, layer, season} from "./db_calls/types_db.ts";

// Anfrage ohne Verlauf (auch Form der Einträge im Verlauf).
const chip = z.string().trim().min(1).max(30);
const base_request = z.object({
    occasions: z.array(chip).max(10),
    seasons: z.array(season).max(5),
    styles: z.array(chip).max(10),
    prompt: z.string().trim().max(500).optional(),
});

// Filter für einen Layer, wie GarmentFilter im Frontend.
export const garment_filter = z.object({
    layers: z.array(layer),
    categories: z.array(category),
    colors: z.array(color),
    seasons: z.array(season),
});
// Ein Filter pro Layer, null = Layer nicht gewählt.
export const idea_filters = z.record(layer, garment_filter.nullable());

// Anfrage der App, mit Verlauf (max. 3, älteste zuerst).
export const outfit_request = base_request.extend({
    history: z.array(z.object({ request: base_request, filters: idea_filters })).max(3).default([]),
});

export type IOutfitRequest = z.infer<typeof outfit_request>;
export type IGarmentFilter = z.infer<typeof garment_filter>;
export type IIdeaFilters = z.infer<typeof idea_filters>;