import {withSupabase} from '@supabase/server'
import {SupabaseClient} from "@supabase/supabase-js";

export default{
    fetch: withSupabase({auth: 'user'}, async (_req, ctx)=>{
        const superbase = ctx.supabase;
        const garment_req_db = await get_user_garment_categories(superbase);
        return Response.json(garment_req_db);
    }),
};

async function get_user_garment_categories(superbase: SupabaseClient){
    const {data, error} = await superbase.from('garments').select('layer, category, seasons, colors');
    if(error)throw error;
    return groupWardrobe(data);
}

type Row = { layer: string; category: string; seasons: string[]; colors: string[] };

function groupWardrobe(garments: Row[]) {
    const groups = new Map<string, { layer: string; category: string; seasons: string[]; colors: Set<string> }>();

    for (const g of garments) {
        const seasons = [...g.seasons].sort();             // gleiche Saisons, egal in welcher Reihenfolge
        const key = `${g.layer}|${g.category}|${seasons.join(',')}`;
        const group = groups.get(key) ?? { layer: g.layer, category: g.category, seasons, colors: new Set() };
        g.colors.forEach((c) => group.colors.add(c));
        groups.set(key, group);
    }
    // nach Layer einsortieren und nummerieren
    const result: Record<Layer, WardrobeRow[]> = { outer: [], top: [], bottom: [], full_body: [], shoes: [] };
    for (const g of groups.values()) {
        const rows = result[g.layer];
        rows.push({ id: `${g.layer}-${rows.length + 1}`, category: g.category, seasons: g.seasons, colors: [...g.colors] });
    }
    return result;
}