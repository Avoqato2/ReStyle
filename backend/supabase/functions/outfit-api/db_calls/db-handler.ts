import {SupabaseClient} from "@supabase/supabase-js";
import {z} from "zod";

import {garmentRow, ICategory, IColor, IGarmentRow, ILayer, ISeason, IWardrobe} from "./types_db.ts";

export type WardrobeResult =
    | { ok: true; wardrobe: IWardrobe }
    | { ok: false; missing: ILayer[]; seasons?: ISeason[] };
// If the seasons aren't submitted than change Line 17 - 19, 25,
// the function group_Wardrobe()

export async function db_garments(superbase: SupabaseClient, seasons: ISeason[]): Promise<WardrobeResult> {
    let garments = await get_user_garments(superbase);
    const missingAll = check_complete(group_Wardrobe(garments));
    if (missingAll.length) {
        console.log(`Wardrobe is missing garments in Layer: ${missingAll}`);
        return {ok: false, missing: missingAll};
    }
    const wardrobe = group_Wardrobe(filterBySeasons(garments, seasons));
    const missingWithSeasons = check_complete(wardrobe);
    if (missingWithSeasons.length) return { ok: false, missing: missingWithSeasons, seasons };

    return { ok: true, wardrobe: remove_bottom_or_top(wardrobe) };
}

async function get_user_garments(superbase: SupabaseClient): Promise<IGarmentRow[]> {
    const { data, error } = await superbase.from('garments').select('layer, category, seasons, colors');

    if(error)throw error;

    let parsed = z.array(garmentRow).safeParse(data);
    if(!parsed.success){
        console.error("Zod Validierungsfehler:",
            JSON.stringify(parsed.error.issues, null, 2)); // format the error nicelyW
        throw new Error(`DB-Daten konnten nicht validiert werden.`);
    }

    return parsed.data;
}

function filterBySeasons(garments: IGarmentRow[], seasons: ISeason[]): IGarmentRow[] {
    if (!seasons.length) return garments;                    // nichts gewählt = alle
    return garments.filter((g) => g.seasons.some((s) => seasons.includes(s)));
}
function check_complete(wardrobe: IWardrobe): ILayer[] {
    const missing: ILayer[] = [];
    if (!wardrobe.shoes.length) missing.push('shoes');
    if (!wardrobe.full_body.length) {
        if (!wardrobe.top.length) missing.push('top');
        if (!wardrobe.bottom.length) missing.push('bottom');
    }
    return missing;
}

function group_Wardrobe(garments: IGarmentRow[]) {
    const groups = new Map<string, { layer: ILayer; category: ICategory; seasons: ISeason[]; colors: Set<IColor> }>();

    for (const g of garments) {
        const seasons = [...g.seasons].sort();             // gleiche Saisons, egal in welcher Reihenfolge
        const key = `${g.layer}|${g.category}|${seasons.join(',')}`;
        const group = groups.get(key) ?? { layer: g.layer, category: g.category, seasons, colors: new Set() };
        g.colors.forEach((c) => group.colors.add(c));
        groups.set(key, group);
    }
    // nach Layer einsortieren und nummerieren
    const result: IWardrobe = { outer: [], top: [], bottom: [], full_body: [], shoes: [] };
    for (const g of groups.values()) {
        const rows = result[g.layer];
        rows.push({ id: `${g.layer}-${rows.length + 1}`, category: g.category, seasons: g.seasons, colors: [...g.colors] });
    }
    return result;
}

function remove_bottom_or_top(wardrobe: IWardrobe): IWardrobe {
    if (wardrobe.top.length && wardrobe.bottom.length) return wardrobe;
    return { ...wardrobe, top: [], bottom: [] };
}