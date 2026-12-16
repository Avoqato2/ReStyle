import {withSupabase} from '@supabase/server';

import {outfit_request} from "./db_aufrufe/types.ts";
import {db_garments} from "./db_aufrufe/db-handler.ts";
// If the seasons aren't submitted than change Line 18 - 23

export default{
    fetch: withSupabase({auth: 'user'}, async (_req, ctx)=>{
        try{
            // 1. Checking the Users input
            const parsed = outfit_request.safeParse(await _req.json());
            if (!parsed.success) {
                console.log(parsed.error);
                return Response.json({ error: 'invalid_input' }, { status: 400 });
            }
            const request = parsed.data;

            // 2. check database garments+
            const result = await db_garments(ctx.supabase, request.seasons);
            if (!result.ok) {
                return Response.json(
                    { error: 'incomplete_wardrobe', missing: result.missing, seasons: result.seasons },
                    { status: 422 },
                );
            }

            // 3. Hier KI anfragen ...
            return Response.json({request, wardrobe: result.wardrobe});
        } catch(error){
            console.error('outfit-api:', error);   // Details nur ins Log
            return Response.json({ error: 'internal_error' }, { status: 500 });
        }
    }),
};