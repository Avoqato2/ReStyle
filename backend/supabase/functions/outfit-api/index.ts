import {withSupabase} from '@supabase/server';

import {outfit_request} from "./types.ts";
import {db_garments} from "./db-handler.ts";

export default{
    fetch: withSupabase({auth: 'user'}, async (_req, ctx)=>{
        try{

            const parsed = outfit_request.safeParse(await _req.json());
            if (!parsed.success) {
                console.log(parsed.error);
                return Response.json({ error: 'invalid_input' }, { status: 400 });
            }

            const request = parsed.data; // ab hier typisiert und geprüft

            const result = await db_garments(ctx.supabase, request.seasons);
            if (!result.ok) {
                return Response.json(
                    { error: 'incomplete_wardrobe', missing: result.missing, seasons: result.seasons },
                    { status: 422 },
                );
            }
            return Response.json({request, wardrobe: result.wardrobe});
        } catch(error){
            console.error('outfit-api:', error);   // Details nur ins Log
            return Response.json({ error: 'internal_error' }, { status: 500 });
        }
    }),
};