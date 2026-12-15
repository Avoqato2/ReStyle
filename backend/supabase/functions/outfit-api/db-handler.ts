import {SupabaseClient} from "@supabase/supabase-js";
import {z} from "zod";

import {IGarmentRow, ILayer, IWardrobeRow, garmentRow, ICategory, ISeason, IColor} from "./types.ts";

export async function get_user_garment_categories(superbase: SupabaseClient){
    const {data, error} = await superbase.from('garments').select('layer, category, seasons, colors');
    if(error)throw error;
    const parsed = z.array(garmentRow).safeParse(data);
    if(!parsed.success){
        console.error("Zod Validierungsfehler:",
            JSON.stringify(parsed.error.issues, null, 2)); // format the error nicely
        throw new Error(`Category-Daten konnten nicht validiert werden.`);
    }
    return groupWardrobe(parsed.data);
}


function groupWardrobe(garments: IGarmentRow[]) {
    const groups = new Map<string, { layer: ILayer; category: ICategory; seasons: ISeason[]; colors: Set<IColor> }>();

    for (const g of garments) {
        const seasons = [...g.seasons].sort();             // gleiche Saisons, egal in welcher Reihenfolge
        const key = `${g.layer}|${g.category}|${seasons.join(',')}`;
        const group = groups.get(key) ?? { layer: g.layer, category: g.category, seasons, colors: new Set() };
        g.colors.forEach((c) => group.colors.add(c));
        groups.set(key, group);
    }
    // nach Layer einsortieren und nummerieren
    const result: Record<ILayer, IWardrobeRow[]> = { outer: [], top: [], bottom: [], full_body: [], shoes: [] };
    for (const g of groups.values()) {
        const rows = result[g.layer];
        rows.push({ id: `${g.layer}-${rows.length + 1}`, category: g.category, seasons: g.seasons, colors: [...g.colors] });
    }
    return result;
}