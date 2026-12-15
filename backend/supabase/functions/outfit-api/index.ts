import {withSupabase} from '@supabase/server';

import {outfit_request} from "./types.ts";
import {get_user_garment_categories} from "./db-handler.ts";

export default{
    fetch: withSupabase({auth: 'user'}, async (_req, ctx)=>{
        const superbase = ctx.supabase;
        const parsed = outfit_request.safeParse(await _req.json());

        if (!parsed.success) {
            console.log(parsed.error);
            return Response.json({ error: 'invalid_input' }, { status: 400 });
        }
        const request = parsed.data; // ab hier typisiert und geprüft
        const garment_req_db = await get_user_garment_categories(superbase);
        return Response.json({request, wardrobe: garment_req_db});
    }),
};