import {withSupabase} from '@supabase/server';

import {ai_error_response} from "./ai_calls/ai-errors.ts";
import {outfit_request} from "./types_index.ts";
import {db_garments} from "./db_calls/db-handler.ts";
import {ai_api_request} from "./ai_calls/ai-outfit-rec.ts";
import {picks_to_filters} from "./ai_calls/filters.ts";
// If the seasons aren't submitted than change Line 21 - 27, 30

export default{
    fetch: withSupabase({auth: 'user'}, async (_req, ctx)=>{
        try{
            // 1. Checking the Users input
            const parsed = outfit_request.safeParse(await _req.json().catch(() => null));
            if (!parsed.success) {
                console.log(parsed.error);
                return Response.json({ error: 'invalid_input' }, { status: 400 });
            }
            const request = parsed.data;

            // 2. check database garments
            const result = await db_garments(ctx.supabase, request.seasons);
            if (!result.ok) {
                return Response.json(
                    { error: 'incomplete_wardrobe', missing: result.missing, seasons: result.seasons },
                    { status: 422 },
                );
            }
            // 3. KI anfragen und IDs in Filter umwandeln
            const ki_answer = await ai_api_request({ request, wardrobe: result.wardrobe });
            const filters = picks_to_filters(ki_answer, result.wardrobe, request.seasons);
            return Response.json({ filters });
        } catch(error){
            console.error('outfit-api:', error);   // Details nur ins Log
            return ai_error_response(error)
                ?? Response.json({ error: 'internal_error' }, { status: 500 });
        }
    }),
};