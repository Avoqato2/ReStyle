import {season} from "./db_calls/types_db.ts";

// Anfrage der App.
const chip = z.string().trim().min(1).max(30);
export const outfit_request = z.object({
    occasions: z.array(chip).max(10),
    seasons: z.array(season).max(5),
    styles: z.array(chip).max(10),
    prompt: z.string().trim().max(500).optional(),
});

export type IOutfitRequest = z.infer<typeof outfit_request>;