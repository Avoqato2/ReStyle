import {IColor, ICategory, ILayer, ISeason, IWardrobe, layer} from "../db_calls/types_db.ts";
import {IGarmentFilter, IIdeaFilters} from "../types_index.ts";

type IPick = { id: string; colors?: IColor[] };
export type IAiAnswer = Record<ILayer, IPick[] | null>;

// Picks der KI (IDs) → Filter pro Layer für den Swiper.
export function picks_to_filters(answer: IAiAnswer, wardrobe: IWardrobe, seasons: ISeason[]): IIdeaFilters {
    const filters = {} as IIdeaFilters;
    for (const l of layer.options) {
        filters[l] = layer_filter(l, answer[l], wardrobe, seasons);
    }
    return filters;
}

export function layer_filter(l: ILayer, picks: IPick[] | null, wardrobe: IWardrobe, seasons: ISeason[]): IGarmentFilter | null {
    if (!picks?.length) return null;
    const categories = new Set<ICategory>();
    const colors = new Set<IColor>();
    const rowSeasons = new Set<ISeason>();

    for (const pick of picks) {
        const row = wardrobe[l].find((r) => r.id === pick.id);
        if (!row) continue; // kann durch das Schema nicht passieren
        categories.add(row.category);
        // nur Farben der Zeile übernehmen, keine/fremde Farben = alle Farben der Zeile
        const picked = (pick.colors ?? []).filter((c) => row.colors.includes(c));
        (picked.length ? picked : row.colors).forEach((c) => colors.add(c));
        row.seasons.forEach((s) => rowSeasons.add(s));
    }
    if (!categories.size) return null;

    // gewählte Saisons: nur die Schnittmenge, sonst alle Saisons der Zeilen
    const finalSeasons = seasons.length ? [...rowSeasons].filter((s) => seasons.includes(s)) : [...rowSeasons];
    return { layers: [l], categories: [...categories], colors: [...colors], seasons: finalSeasons };
}