import {z} from "zod";
import {IWardrobe, ILayer, color} from "../db_calls/types_db.ts";
import {IOutfitRequest} from "../types_index.ts";

export type IUsersRequestANDWardrobe = { request: IOutfitRequest; wardrobe: IWardrobe };

/** Timeout pro Aufruf (Env TIMEOUT_MS, Standard 60 s). An generateText/streamText als abortSignal übergeben. */
export const timeout = () => AbortSignal.timeout(Number(Deno.env.get("TIMEOUT_MS") || 60000));

// Erlaubte Picks für einen Layer: nur IDs dieser Garderobe, 1–3 Stück. Leerer Layer = nur null.
function pick_list(wardrobe: IWardrobe, l: ILayer) {
    const ids = wardrobe[l].map((row) => row.id);
    if (!ids.length) return z.null();
    const pick = z.object({
        id: z.enum(ids as [string, ...string[]]),
        colors: z.array(color).optional(),
    });
    return z.array(pick).min(1).max(3);
}

export function build_answer_schema(wardrobe: IWardrobe) {
    return z.object({
        outer: pick_list(wardrobe, 'outer').nullable(),
        top: pick_list(wardrobe, 'top').nullable(),
        bottom: pick_list(wardrobe, 'bottom').nullable(),
        full_body: pick_list(wardrobe, 'full_body').nullable(),
        shoes: pick_list(wardrobe, 'shoes'), // Pflicht, check_complete garantiert Schuhe
    }).refine(
        // Einteiler ODER Ober- + Unterteil
        (a) => a.full_body ? !a.top && !a.bottom : !!a.top && !!a.bottom,
        { message: 'full_body XOR top + bottom' },
    );
}